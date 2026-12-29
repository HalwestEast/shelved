"use client";

import { useState } from "react";
import { BookModal } from "@/components/book-modal";
import { Poster } from "@/components/poster";
import type { Book, SearchResult } from "@/lib/books";
import { formatYear } from "@/lib/format-year";

export function BookItem({
  book,
  source,
}: {
  book: Book;
  source: SearchResult["source"];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const authors = book.authors.join(", ") || "Unknown author";

  return (
    <li>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        className="block cursor-pointer text-start font-normal hover:underline"
      >
        <Poster src={book.cover} className="mb-2 w-40" />
        <span dir="auto">{book.title}</span>
      </button>
      <p className="text-sm text-muted">{authors}</p>
      {book.year && (
        <p className="text-sm text-muted">{formatYear(book.year)}</p>
      )}

      {isOpen && (
        <BookModal
          book={book}
          source={source}
          onClose={() => setIsOpen(false)}
        />
      )}
    </li>
  );
}
