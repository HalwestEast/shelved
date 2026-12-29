import type { Book } from "@/lib/books";

// The details in a book's pop-up, for the server and the browser. A list is
// saved without descriptions, and no source knows everything about every book.

export type BookDetails = Partial<
  Pick<Book, "year" | "pages" | "description" | "genres">
>;

export type DetailName = keyof BookDetails;

export type DetailSource = "Hardcover" | "Google Books" | "Open Library";

export type FoundDetails = {
  details: BookDetails;
  /** Where each detail comes from. */
  sources: Partial<Record<DetailName, DetailSource>>;
  /** Whether a source failed. Then the next try could find more. */
  isIncomplete?: boolean;
};

export const DETAILS: DetailName[] = ["year", "pages", "description", "genres"];

/** Which of these details we still don't know. */
export function getMissing(details: BookDetails, names = DETAILS) {
  return names.filter((name) => isEmpty(details[name]));
}

/** Adds what is missing. A detail that is already there never changes. */
export function addMissing(
  { details, sources }: FoundDetails,
  extra: BookDetails,
  source: DetailSource,
): FoundDetails {
  const added = getMissing(details).filter((name) => !isEmpty(extra[name]));
  const pick = <Value>(getValue: (name: DetailName) => Value) =>
    Object.fromEntries(added.map((name) => [name, getValue(name)]));
  return {
    details: { ...details, ...pick((name) => extra[name]) },
    sources: { ...sources, ...pick(() => source) },
  };
}

function isEmpty(value: BookDetails[DetailName]) {
  return Array.isArray(value) ? value.length === 0 : !value;
}
