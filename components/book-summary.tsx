import { Poster } from "@/components/poster";
import type { Book } from "@/lib/books";
import { formatYear } from "@/lib/format-year";

/** One line about a book: small cover, title, year and authors. */
export function BookSummary({
  book,
}: {
  book: Pick<Book, "title" | "authors" | "year" | "cover">;
}) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-4">
      <Poster src={book.cover} sizes="48px" className="w-12 shrink-0" />
      <BookText book={book} />
    </span>
  );
}

/** The title, year and authors. It fades in when a list changes its layout. */
export function BookText({
  book,
}: {
  book: Pick<Book, "title" | "authors" | "year">;
}) {
  return (
    <span data-fade-in className="min-w-0">
      <span className="block wrap-break-word">
        <bdi className="font-normal">{book.title}</bdi>{" "}
        <span className="text-sm text-muted tabular-nums">
          {formatYear(book.year)}
        </span>
      </span>
      <span dir="auto" className="block text-sm text-muted">
        {book.authors.join(", ") || "Unknown author"}
      </span>
    </span>
  );
}
