"use client";

import { useState } from "react";
import { BookModal } from "@/components/book-modal";
import { Cover } from "@/components/cover";
import { ShadedCover } from "@/components/shaded-cover";
import type { Book } from "@/lib/books";
import { formatYear } from "@/lib/format-year";

export function BookItem({ book }: { book: Book }) {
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
        <ShadedCover src={book.cover}>
          <Cover src={book.cover} className="size-full object-left-bottom" />
        </ShadedCover>
        <span dir="auto">{book.title}</span>
      </button>
      <p className="text-sm text-muted">{authors}</p>
      {book.year && (
        <p className="text-sm text-muted">{formatYear(book.year)}</p>
      )}

      {isOpen && <BookModal book={book} onClose={() => setIsOpen(false)} />}
    </li>
  );
}
