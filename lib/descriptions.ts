"use client";

import { useEffect, useState } from "react";
import type { Book, Description, SearchResult } from "@/lib/books";

type DescribedBook = Pick<
  Book,
  "id" | "title" | "authors" | "description" | "isbn"
> & { source?: SearchResult["source"] };

/** Null when there is no description. */
type Found = Description | null;

// How many books to ask Hardcover about at once.
const BATCH_SIZE = 100;

// What has been found, and what is still on its way. Both stay in memory until
// the page is closed, so every description is only loaded once.
const found = new Map<string, Found>();
const loading = new Map<string, Promise<Found>>();
let queue: Promise<unknown> = Promise.resolve();

/**
 * Loads the descriptions of these books before anyone asks for them. Lists are
 * saved without descriptions, and the pop-up should not have to wait.
 */
export function preloadDescriptions(books: DescribedBook[]) {
  const missing = books.filter(
    (book) => !book.description && !loading.has(getKey(book)),
  );
  const onHardcover = missing.filter(({ source }) => source === "Hardcover");
  for (let i = 0; i < onHardcover.length; i += BATCH_SIZE) {
    const batch = onHardcover.slice(i, i + BATCH_SIZE);
    const ids = batch.map(({ id }) => id).join();
    const answer = getJson<Record<string, string>>(
      `/api/descriptions?ids=${ids}`,
    ).catch((): Record<string, string> => ({}));
    for (const book of batch) {
      const result = answer.then((descriptions) => {
        const description = descriptions[book.id];
        return description
          ? ({ description, source: "Hardcover" } as const)
          : lookUpInTurn(book);
      });
      remember(book, result);
    }
  }
  for (const book of missing) {
    if (book.source !== "Hardcover") remember(book, lookUpInTurn(book));
  }
}

/** Undefined while it is still loading. */
export function useDescription(book: DescribedBook): Found | undefined {
  const key = getKey(book);
  const [result, setResult] = useState(() =>
    book.description
      ? { description: book.description, source: book.source ?? "Hardcover" }
      : found.get(key),
  );

  useEffect(() => {
    if (result !== undefined) return;
    let active = true;
    if (!loading.has(key)) preloadDescriptions([book]);
    loading.get(key)?.then((description) => {
      if (active) setResult(description);
    });
    return () => {
      active = false;
    };
  }, [book, key, result]);

  return result;
}

function getKey({ source, id }: DescribedBook) {
  return `${source}-${id}`;
}

function remember(book: DescribedBook, result: Promise<Found>) {
  const key = getKey(book);
  const safe = result.then(
    (description) => {
      found.set(key, description);
      return description;
    },
    () => {
      loading.delete(key); // Try again next time.
      return null;
    },
  );
  loading.set(key, safe);
}

// Books that Hardcover knows nothing about are looked up one by one, and only
// one at a time, to leave room for the covers.
function lookUpInTurn(book: DescribedBook): Promise<Found> {
  const result = queue.then(() => lookUp(book));
  queue = result.catch(() => {});
  return result;
}

function lookUp({ id, title, authors, isbn, source }: DescribedBook) {
  const params = new URLSearchParams({ title });
  if (authors[0]) params.set("author", authors[0]);
  if (isbn) params.set("isbn", isbn);
  if (source === "Hardcover") params.set("hardcoverId", id);
  return getJson<Found>(`/api/description?${params}`);
}

async function getJson<Data>(url: string): Promise<Data> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Lookup failed: ${res.status}`);
  return res.json();
}
