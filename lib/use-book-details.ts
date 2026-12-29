"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  addMissing,
  getMissing,
  type BookDetails,
  type FoundDetails,
} from "@/lib/book-details";
import type { Book, HardcoverDetails, SearchResult } from "@/lib/books";

type KnownBook = Pick<Book, "id" | "title" | "authors" | "isbn"> &
  BookDetails & { source: SearchResult["source"] };

type State = FoundDetails & { isLoading: boolean };

const NOTHING: FoundDetails = { details: {}, sources: {} };

// How many books to ask Hardcover about at once.
const BATCH_SIZE = 100;

// What has been found so far. It stays in memory until the page is closed, so
// every book is only looked up once.
const states = new Map<string, State>();
const listeners = new Set<() => void>();

// Books that Hardcover doesn't know everything about are looked up one by one,
// to leave room for the covers. Only the one that someone opened doesn't wait.
type Job = { book: KnownBook; askHardcover?: boolean };
const waiting: Job[] = [];
let isWorking = false;
let openedKey = "";

/**
 * Loads the missing details of these books before anyone asks for them. Lists
 * are saved without descriptions, and the pop-up should not have to wait.
 */
export function preloadDetails(books: KnownBook[]) {
  const missing = books.filter((book) => {
    const state = states.get(getKey(book));
    const isDone = state && (state.isLoading || !state.isIncomplete);
    return !isDone && getMissing(book).length > 0;
  });
  for (const book of missing) save(book, getFound(book), true);

  const onHardcover = missing.filter(({ source }) => source === "Hardcover");
  for (let i = 0; i < onHardcover.length; i += BATCH_SIZE) {
    askHardcover(onHardcover.slice(i, i + BATCH_SIZE));
  }
  lookUpInTurn(
    missing
      .filter(({ source }) => source !== "Hardcover")
      .map((book) => ({ book })),
  );
}

/**
 * What the book itself says, plus what was found for it. `isLoading` is true
 * as long as more can come.
 */
export function useBookDetails(
  book: Omit<KnownBook, "source">,
  source: KnownBook["source"],
) {
  const key = getKey({ ...book, source });
  const state = useSyncExternalStore(
    subscribe,
    () => states.get(key),
    () => undefined,
  );

  useEffect(() => {
    openedKey = key;
    preloadDetails([{ ...book, source }]);
    lookUpOpened();
  }, [book, key, source]);

  const { year, pages, description, genres } = book;
  const own = { year, pages, description, genres };
  const missing = getMissing(own);
  const found = state ?? NOTHING;
  return {
    ...addMissing({ details: own, sources: {} }, found.details, "Hardcover")
      .details,
    /** The other places that some of the details come from. */
    otherSources: [
      ...new Set(missing.map((name) => found.sources[name])),
    ].filter((source) => source && source !== "Hardcover"),
    isLoading: missing.length > 0 && (state?.isLoading ?? true),
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getKey({ source, id }: Pick<KnownBook, "source" | "id">) {
  return `${source}-${id}`;
}

function getFound(book: KnownBook): FoundDetails {
  return states.get(getKey(book)) ?? NOTHING;
}

function save(book: KnownBook, found: FoundDetails, isLoading: boolean) {
  states.set(getKey(book), { ...found, isLoading });
  for (const listener of listeners) listener();
}

async function askHardcover(books: KnownBook[]) {
  const ids = books.map(({ id }) => id).join();
  const answer = await getJson<Record<string, HardcoverDetails>>(
    `/api/details/hardcover?ids=${ids}`,
  ).catch(() => null);

  const unfinished: Job[] = [];
  for (const book of books) {
    const known = answer?.[book.id];
    const found = addMissing(getFound(book), known ?? {}, "Hardcover");
    const isUnfinished = getNeeded(book, found).length > 0;
    save(book, found, isUnfinished);
    if (isUnfinished) {
      unfinished.push({
        book: { ...book, isbn: book.isbn ?? known?.isbn },
        askHardcover: !answer,
      });
    }
  }
  lookUpInTurn(unfinished);
}

async function lookUpInTurn(jobs: Job[]) {
  waiting.push(...jobs);
  lookUpOpened();
  if (isWorking) return;
  isWorking = true;
  for (let job = waiting.shift(); job; job = waiting.shift()) await lookUp(job);
  isWorking = false;
}

function lookUpOpened() {
  const index = waiting.findIndex(({ book }) => getKey(book) === openedKey);
  if (index >= 0) waiting.splice(index, 1).forEach(lookUp);
}

async function lookUp(job: Job) {
  // Without an answer, try again the next time someone opens the book.
  const found = await askEveryone(job).catch((): FoundDetails => ({
    ...NOTHING,
    isIncomplete: true,
  }));
  const known = getFound(job.book);
  save(
    job.book,
    {
      details: { ...found.details, ...known.details },
      sources: { ...found.sources, ...known.sources },
      isIncomplete: found.isIncomplete,
    },
    false,
  );
}

/** What neither the book itself nor the answers so far say. */
function getNeeded(book: KnownBook, found: FoundDetails) {
  return getMissing(book).filter((name) => !(name in found.details));
}

function askEveryone({ book, askHardcover }: Job) {
  const { id, title, authors, isbn, source } = book;
  const need = getNeeded(book, getFound(book)).join();
  const params = new URLSearchParams({ title, need });
  if (authors[0]) params.set("author", authors[0]);
  if (isbn) params.set("isbn", isbn);
  if (askHardcover) params.set("hardcoverId", id);
  if (source === "Google Books") params.set("googleId", id);
  return getJson<FoundDetails>(`/api/details?${params}`);
}

async function getJson<Data>(url: string): Promise<Data> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Lookup failed: ${res.status}`);
  return res.json();
}
