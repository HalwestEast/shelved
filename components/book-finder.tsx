"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { BookSummary } from "@/components/book-summary";
import { BookRowsSkeleton } from "@/components/skeletons";
import type { SearchResult } from "@/lib/books";
import { bookKey, toListBook, type ListBook } from "@/lib/lists";

type Search =
  | { status: "idle" | "loading" | "failed" }
  | { status: "done"; source: SearchResult["source"]; results: ListBook[] };

const MIN_LETTERS = 2;
// Wait for a pause in typing, because the book services limit how many searches
// can be made per minute.
const TYPING_PAUSE = 350;

/** A search field with a menu of results. Picking one calls onAdd. */
export function BookFinder({
  books,
  onAdd,
}: {
  books: ListBook[];
  onAdd: (book: ListBook) => void;
}) {
  const menuId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number>(undefined);
  const requestRef = useRef<AbortController>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const [open, setOpen] = useState(false);
  // The highlighted result, or null until an arrow key is pressed.
  const [picked, setPicked] = useState<number | null>(null);
  const [added, setAdded] = useState("");

  const results = search.status === "done" ? search.results : [];
  const keysInList = new Set(books.map(bookKey));
  const isInList = (book: ListBook) => keysInList.has(bookKey(book));
  const active = picked ?? results.findIndex((book) => !isInList(book));
  const showMenu = open && search.status !== "idle";
  const showResults = showMenu && results.length > 0;

  function stopSearch() {
    window.clearTimeout(timerRef.current);
    requestRef.current?.abort();
  }

  // Next.js keeps this page in memory after leaving it, so stop and clear an
  // unfinished search.
  useLayoutEffect(
    () => () => {
      stopSearch();
      setQuery("");
      setSearch({ status: "idle" });
    },
    [],
  );

  function handleChange(value: string) {
    // Stop the previous search, so slow old results can't replace new ones.
    stopSearch();
    setQuery(value);
    setPicked(null);
    setOpen(true);

    const trimmed = value.trim();
    if (trimmed.length < MIN_LETTERS) {
      setSearch({ status: "idle" });
      return;
    }
    setSearch({ status: "loading" });
    timerRef.current = window.setTimeout(
      () => runSearch(trimmed),
      TYPING_PAUSE,
    );
  }

  async function runSearch(text: string) {
    const request = new AbortController();
    requestRef.current = request;
    setSearch({ status: "loading" });
    try {
      // "Dune" and "dune" find the same books, so they share one kept answer.
      const params = new URLSearchParams({ q: text.toLowerCase() });
      const res = await fetch(`/api/search?${params}`, {
        signal: request.signal,
      });
      if (!res.ok) throw new Error(`Search failed: ${res.status}`);
      const { source, books }: SearchResult = await res.json();
      if (request.signal.aborted) return;
      setSearch({
        status: "done",
        source,
        results: books.map((book) => toListBook(book, source)),
      });
    } catch {
      if (!request.signal.aborted) setSearch({ status: "failed" });
    }
  }

  function add(book: ListBook | undefined) {
    inputRef.current?.focus();
    if (!book || isInList(book)) return;
    onAdd(book);
    setAdded(`${book.title} added`);
    setQuery("");
    setPicked(null);
    setSearch({ status: "idle" });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Enter and the arrows also choose words in some Asian keyboards.
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Enter") {
      event.preventDefault(); // Don't save the whole list.
      if (search.status === "failed") runSearch(query.trim());
      else if (showResults) add(results[active]);
      else setOpen(true);
    } else if (event.key === "Escape" && showMenu) {
      event.preventDefault();
      setOpen(false);
    } else if (
      showResults &&
      (event.key === "ArrowDown" || event.key === "ArrowUp")
    ) {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = (active + step + results.length) % results.length;
      setPicked(next);
      document
        .getElementById(`${menuId}-${next}`)
        ?.scrollIntoView({ block: "nearest" });
    }
  }

  return (
    <div
      className="relative min-w-0 flex-1 basis-72 sm:max-w-md"
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div className="flex">
        <button
          type="button"
          onClick={() => add(showResults ? results[active] : undefined)}
          className="h-10 cursor-pointer rounded-s-xs bg-foreground px-4 text-sm font-normal text-background"
        >
          Add
        </button>
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Find a book to add"
          aria-autocomplete="list"
          aria-expanded={showResults}
          aria-controls={menuId}
          aria-activedescendant={
            showResults && active >= 0 ? `${menuId}-${active}` : undefined
          }
          dir="auto"
          value={query}
          maxLength={200}
          placeholder="Find by title or author…"
          autoComplete="off"
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className="h-10 min-w-0 flex-1 rounded-e-xs border-b border-line bg-foreground/5 px-3 outline-none transition-colors placeholder:text-muted focus:border-foreground"
        />
      </div>

      <p role="status" className="sr-only">
        {added}
      </p>

      <div
        hidden={!showMenu}
        // Keep focus in the input, so the menu stays open during a click.
        onMouseDown={(event) => event.preventDefault()}
        className="absolute inset-x-0 top-full z-20 mt-1 max-h-96 overflow-y-auto border border-line bg-background shadow-lg shadow-black/20"
      >
        <p role="status" className="px-3 py-2 text-xs text-muted">
          {search.status === "loading" && "Searching…"}
          {search.status === "failed" &&
            "The search failed. Press Enter to try again."}
          {search.status === "done" &&
            (results.length === 0
              ? "No results."
              : `${results.length} results from ${search.source}`)}
        </p>
        {search.status === "loading" && <BookRowsSkeleton />}
        <ul id={menuId} role="listbox" aria-label="Search results">
          {results.map((book, index) => (
            <li
              key={bookKey(book)}
              id={`${menuId}-${index}`}
              role="option"
              aria-selected={index === active}
              aria-disabled={isInList(book)}
              onClick={() => add(book)}
              onMouseMove={() => setPicked(index)}
              className="flex cursor-pointer items-center gap-4 border-t border-line px-3 py-2 aria-disabled:cursor-default aria-disabled:opacity-50 aria-selected:bg-foreground/5"
            >
              <BookSummary book={book} />
              {isInList(book) && (
                <span className="shrink-0 text-xs text-muted">
                  In this list
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
