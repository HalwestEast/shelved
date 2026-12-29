import type { Book, SearchResult } from "@/lib/books";

// What a list looks like, for the server and the browser. The lists themselves
// are in the database: see lib/list-store.ts.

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
  /** When false, only people who have the link can find the list. */
  onProfile: boolean;
  /** Whether an admin put it on the lists page. */
  published: boolean;
  /** Null for lists that Shelved itself publishes. */
  owner: { username: string; name: string } | null;
  /** Who made the list, when it comes from somewhere else. */
  source: { name: string; url: string } | null;
  updatedAt: string;
};

/** The parts of a list that its owner can edit. */
export type ListDraft = Pick<
  BookList,
  "name" | "description" | "ranked" | "books" | "onProfile"
>;

/** Enough to show a list between other lists. */
export type ListSummary = Pick<
  BookList,
  "id" | "name" | "description" | "onProfile" | "published" | "source"
> & {
  bookCount: number;
  /** The covers of the first books. Null for a book without one. */
  covers: (string | null)[];
};

/** How many covers a ListSummary has at most. */
export const SUMMARY_COVERS = 5;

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

export function countBooks(count: number) {
  return `${count} ${count === 1 ? "book" : "books"}`;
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
