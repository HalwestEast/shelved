"use client";

import { Fragment, useId } from "react";
import { Cover } from "@/components/cover";
import { Modal } from "@/components/modal";
import type { Book, SearchResult } from "@/lib/books";
import { useDescription } from "@/lib/descriptions";
import { formatYear } from "@/lib/format-year";

/** A search result, or a book from a list, which was saved with fewer details. */
type DetailedBook = Pick<
  Book,
  | "id"
  | "title"
  | "authors"
  | "year"
  | "cover"
  | "pages"
  | "description"
  | "isbn"
> & { genres?: string[]; source?: SearchResult["source"] };

/** Everything we know about a book. Opens when it is rendered. */
export function BookModal({
  book,
  onClose,
}: {
  book: DetailedBook;
  onClose: () => void;
}) {
  const titleId = useId();
  const found = useDescription(book);
  const paragraphs = found?.description.trim().split(/\n\s*\n/) ?? [];
  const facts = [
    { label: "Published", value: formatYear(book.year) },
    { label: "Pages", value: book.pages },
  ].filter((fact) => fact.value);
  const genres = [...new Set(book.genres)];

  return (
    <Modal labelledBy={titleId} onClose={onClose}>
      <header className="flex items-start gap-6 sm:gap-8">
        <Cover
          src={book.cover}
          className={`w-28 shrink-0 sm:w-40 ${
            book.cover
              ? "h-auto shadow-md shadow-black/15 outline outline-foreground/10"
              : ""
          }`}
        />
        <div className="min-w-0 flex-1">
          <h2
            id={titleId}
            dir="auto"
            className="text-2xl leading-tight font-light tracking-tight text-balance wrap-break-word sm:text-3xl"
          >
            {book.title}
          </h2>
          <p dir="auto" className="mt-2 leading-snug text-muted">
            <AuthorNames names={book.authors} />
          </p>
          {facts.length > 0 && (
            <dl className="mt-6 flex divide-x divide-line">
              {facts.map(({ label, value }) => (
                <div key={label} className="px-6 first:ps-0 last:pe-0">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="mt-1 font-normal tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </header>

      <section className="mt-8 border-t border-line pt-6">
        <h3 className="text-sm font-normal">About this book</h3>
        <div
          aria-live="polite"
          className="mt-3 max-w-prose space-y-4 leading-[1.7]"
        >
          {paragraphs.map((paragraph, index) => (
            <p
              key={index}
              dir="auto"
              className="whitespace-pre-line text-foreground/85"
            >
              {paragraph}
            </p>
          ))}
          {found === null && <p className="text-muted">No description.</p>}
          {found === undefined && <LoadingText />}
        </div>
        {!book.description && found?.source === "Google Books" && (
          <p className="mt-4 text-xs text-muted">
            Description from Google Books
          </p>
        )}
      </section>

      {genres.length > 0 && (
        <ul
          aria-label="Categories"
          className="mt-8 flex flex-wrap gap-2 border-t border-line pt-6"
        >
          {genres.map((genre) => (
            <li
              key={genre}
              className="rounded-xs border border-line px-2.5 py-1 text-xs text-muted"
            >
              {genre}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

/** Grey lines in the place of the text. */
function LoadingText() {
  return (
    <div className="animate-pulse space-y-3 pt-1.5 motion-reduce:animate-none">
      <p className="sr-only">Looking for a description…</p>
      {["w-full", "w-11/12", "w-full", "w-2/3"].map((width, index) => (
        <div
          key={index}
          className={`h-3 rounded-xs bg-foreground/10 ${width}`}
        />
      ))}
    </div>
  );
}

// Lines break between names. A name only wraps if it is wider than the column.
function AuthorNames({ names }: { names: string[] }) {
  if (names.length === 0) return "Unknown author";
  return names.map((name, index) => (
    <Fragment key={index}>
      <span className="inline-block max-w-full">
        {name}
        {index < names.length - 1 && ","}
      </span>{" "}
    </Fragment>
  ));
}
