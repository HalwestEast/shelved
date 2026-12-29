import type { SearchResult } from "@/lib/books";
import { bookKey, type ListBook, type ListDraft } from "@/lib/lists";

// Anyone can send anything to the server, not only our own form. So this builds
// a new list with only the parts we know, and only if they make sense.

const MAX_BOOKS = 500;
const SOURCES: SearchResult["source"][] = ["Hardcover", "Google Books"];

/** Returns null when it isn't a list. */
export function parseListDraft(input: unknown): ListDraft | null {
  if (!isObject(input)) return null;
  const name = readText(input.name, 100);
  // The oldest lists had numbered spots instead of books. Empty ones were null.
  const books = input.books ?? input.spots;
  if (!name || !Array.isArray(books) || books.length > MAX_BOOKS) return null;

  const byKey = new Map<string, ListBook>();
  for (const item of books) {
    const book = parseBook(item);
    if (book) byKey.set(bookKey(book), book);
  }
  return {
    name,
    description: readText(input.description, 500) ?? "",
    ranked: input.ranked === true || Array.isArray(input.spots),
    onProfile: input.onProfile !== false,
    books: [...byKey.values()],
  };
}

function parseBook(input: unknown): ListBook | null {
  if (!isObject(input)) return null;
  const source = SOURCES.find((known) => known === input.source);
  const id = readText(input.id, 40);
  const title = readText(input.title, 500);
  if (!source || !id || !/^[\w-]+$/.test(id) || !title) return null;

  const pages = Number(input.pages);
  return {
    source,
    id,
    title,
    authors: readTexts(input.authors, 20),
    year: readText(input.year, 10),
    cover: isCover(input.cover) ? input.cover : undefined,
    genres: readTexts(input.genres, 3),
    pages: Number.isInteger(pages) && pages > 0 ? pages : undefined,
  };
}

/** Only the places that next.config.ts allows. Others would break the page. */
function isCover(input: unknown): input is string {
  if (typeof input !== "string" || input.length > 1000) return false;
  const url = URL.parse(input);
  if (url?.protocol !== "https:" || url.port) return false;
  return (
    url.hostname === "assets.hardcover.app" ||
    (url.hostname === "books.google.com" && url.pathname === "/books/content")
  );
}

function isObject(input: unknown): input is Record<string, unknown> {
  return typeof input === "object" && input !== null;
}

function readText(input: unknown, maxLength: number) {
  if (typeof input !== "string") return undefined;
  // Postgres can't store the character with number 0.
  const text = input.replaceAll("\0", "").trim();
  return text ? Array.from(text).slice(0, maxLength).join("") : undefined;
}

function readTexts(input: unknown, maxCount: number) {
  if (!Array.isArray(input)) return [];
  const texts = input
    .slice(0, maxCount)
    .map((text) => readText(text, 200))
    .filter((text) => text !== undefined);
  return [...new Set(texts)];
}
