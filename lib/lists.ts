import { useSyncExternalStore } from "react";
import type { Book, SearchResult } from "@/lib/books";

// Lists are kept in this browser's localStorage for now. When there is a
// database, only this file should need to change.

// Only what a list needs to show. `source` and `id` together identify a book.
export type ListBook = Pick<
  Book,
  "id" | "title" | "authors" | "year" | "cover"
> & {
  source: SearchResult["source"];
  /** Missing on books that were saved before lists kept genres. */
  genres?: string[];
  /** How many pages the book has. Not every source knows it. */
  pages?: number;
};

export type BookList = {
  id: string;
  name: string;
  description: string;
  /** Whether to show each book's position. */
  ranked: boolean;
  /** In the order chosen by the list's owner. */
  books: ListBook[];
  createdAt: string;
  updatedAt: string;
};

/** The parts of a list that its owner can edit. */
export type ListDraft = Pick<
  BookList,
  "name" | "description" | "ranked" | "books"
>;

// Lists used to have a fixed number of numbered spots, and an empty spot was
// null. Lists saved like that are converted when they are read.
type StoredList = Pick<BookList, "id" | "name" | "description" | "createdAt"> &
  Partial<BookList> & { spots?: (ListBook | null)[] };

const STORAGE_KEY = "shelved:lists";
const listeners = new Set<() => void>();

// React needs the same array back while nothing has changed, so parse only when
// the stored text is different.
let cachedText: string | null = null;
let cachedLists: BookList[] = [];

function readLists(): BookList[] {
  let text: string | null = null;
  try {
    text = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage is blocked in this browser. Saving will report the error.
  }
  if (text !== cachedText) {
    cachedText = text;
    cachedLists = parseLists(text);
  }
  return cachedLists;
}

function parseLists(text: string | null): BookList[] {
  try {
    const lists: unknown = JSON.parse(text ?? "[]");
    return Array.isArray(lists)
      ? lists
          .filter(
            (list) =>
              list?.id &&
              (Array.isArray(list.books) || Array.isArray(list.spots)),
          )
          .map(toBookList)
      : [];
  } catch {
    return [];
  }
}

function toBookList({ spots, ...list }: StoredList): BookList {
  return {
    ...list,
    books: list.books ?? spots?.filter((book) => book !== null) ?? [],
    // Spots always showed their number.
    ranked: list.ranked ?? spots !== undefined,
    updatedAt: list.updatedAt ?? list.createdAt,
  };
}

/** Throws if the browser's storage is full or blocked. */
function writeLists(lists: BookList[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lists));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Fires when another tab changes the lists.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** All lists, newest first, or null while the page is still loading. */
export function useLists(): BookList[] | null {
  return useSyncExternalStore(subscribe, readLists, () => null);
}

/**
 * Saves a new list, or the changes to the list with this id. Returns the id.
 * Throws if the browser's storage is full or blocked.
 */
export function saveList(draft: ListDraft, id = createId()): string {
  const lists = readLists();
  const now = new Date().toISOString();
  const existing = lists.find((list) => list.id === id);
  const saved: BookList = {
    ...draft,
    name: draft.name.trim(),
    description: draft.description.trim(),
    id,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  writeLists(
    existing
      ? lists.map((list) => (list === existing ? saved : list))
      : [saved, ...lists],
  );
  return id;
}

/** Gives books another cover, by their Hardcover id, in every list. */
export function replaceCovers(covers: Map<string, string>) {
  const lists = readLists();
  const isChanged = ({ source, id }: ListBook) =>
    source === "Hardcover" && covers.has(id);
  if (!lists.some(({ books }) => books.some(isChanged))) return;
  writeLists(
    lists.map((list) => ({
      ...list,
      books: list.books.map((book) =>
        isChanged(book) ? { ...book, cover: covers.get(book.id) } : book,
      ),
    })),
  );
}

export function deleteList(listId: string) {
  writeLists(readLists().filter((list) => list.id !== listId));
}

// Sources can return a long tail of odd genres. The first few are the most
// common ones, which is enough for the book's details.
const GENRES_PER_BOOK = 3;

export function toListBook(
  book: Book,
  source: SearchResult["source"],
): ListBook {
  const { id, title, authors, year, cover, pages } = book;
  const genres = book.genres.slice(0, GENRES_PER_BOOK);
  return { source, id, title, authors, year, cover, genres, pages };
}

/** The same book always has the same key, and no two books share one. */
export function bookKey(book: Pick<ListBook, "id" | "source">) {
  return `${book.source}-${book.id}`;
}

export function countBooks({ books }: BookList) {
  return `${books.length} ${books.length === 1 ? "book" : "books"}`;
}

export const SORTS = {
  title: "Title",
  author: "Author",
  newest: "Newest first",
  oldest: "Oldest first",
};

export type Sort = keyof typeof SORTS;

/** For Array.sort. Books without an author or a year go last. */
export function compareBooks(a: ListBook, b: ListBook, sort: Sort): number {
  if (sort === "title") {
    return a.title.localeCompare(b.title, undefined, { numeric: true });
  }
  if (sort === "author") {
    const [first, second] = [a.authors[0], b.authors[0]];
    if (!first || !second) return Number(!first) - Number(!second);
    return first.localeCompare(second);
  }
  const [first, second] = [getYear(a), getYear(b)];
  if (first === null || second === null) {
    return Number(first === null) - Number(second === null);
  }
  return sort === "newest" ? second - first : first - second;
}

function getYear(book: ListBook) {
  const year = Number(book.year || NaN);
  return Number.isNaN(year) ? null : year;
}

// crypto.randomUUID() is missing on plain http:// pages, such as when testing
// on a phone over Wi-Fi, so build an id from random bytes instead.
function createId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
