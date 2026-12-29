"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Bookshelf } from "@/components/motion/bookshelf";
import { ShelfSkeleton } from "@/components/skeletons";
import {
  loadSpineColors,
  PLAIN_SPINE,
  type SpineColors,
} from "@/lib/cover-color";
import { getCoverUrl } from "@/lib/cover-url";
import { formatYear } from "@/lib/format-year";
import { bookKey, type ListBook } from "@/lib/lists";
import { useBookDetails } from "@/lib/use-book-details";

// All sizes are in pixels.
const BOOK_HEIGHT = 300;
const COVER_WIDTH = 200;
const GAP = 3; // between closed books
const OPEN_GAP = 16; // on each side of the open book
const SPINE_WIDTH = 32; // like a normal paperback of about 300 pages
const PHONE_WIDTH = 640;
const EDGE_FADE = 28; // how far the shelf fades out at its edges on a phone

/** The books of a list on one or more shelves, with one book pulled out. */
export function ListShelf({
  books,
  ranked,
  openId,
  onOpen,
  sound,
  onShowDetails,
}: {
  books: ListBook[];
  ranked: boolean;
  /** The key of the book to pull out. Without one, it is the first book. */
  openId: string | null;
  onOpen: (id: string | null) => void;
  sound: boolean;
  onShowDetails: (book: ListBook) => void;
}) {
  const covers = books.map(({ cover }) => cover && getCoverUrl(cover));
  const colors = useSpineColors(covers);

  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    setWidth(element.clientWidth);
    return () => observer.disconnect();
  }, []);

  const spines = books.map((book, index) => ({
    id: bookKey(book),
    title: book.title,
    author: book.authors[0],
    mark: ranked ? String(index + 1) : undefined,
    coverImage: covers[index],
    thickness: SPINE_WIDTH,
    ...(colors[covers[index] ?? ""] ?? PLAIN_SPINE),
  }));
  // There is always one book pulled out.
  const open = books.find((book) => bookKey(book) === openId) ?? books[0];
  const shownId = open ? bookKey(open) : null;

  // The server doesn't know how wide the shelf is, so it draws a grey one.
  if (width === 0 && books.length > 0) {
    return (
      <div ref={ref}>
        <ShelfSkeleton count={books.length} />
      </div>
    );
  }

  return (
    <div ref={ref} data-shelf className="pt-6">
      {width > 0 &&
        fillShelves(spines, width).map((shelf, index) => (
          <div key={index}>
            <div className="relative">
              {/* The board. The books stand on it, 32px above the bottom. */}
              <div
                data-line
                className="absolute inset-x-0 bottom-8 border-t border-line"
              />
              <Bookshelf
                books={shelf}
                value={shownId}
                closable={false}
                onValueChange={onOpen}
                onOpenBookClick={() => open && onShowDetails(open)}
                height={BOOK_HEIGHT}
                coverRatio={COVER_WIDTH / BOOK_HEIGHT}
                gap={GAP}
                openGap={OPEN_GAP}
                sound={sound}
                labels={{ label: `Shelf ${index + 1}` }}
              />
            </div>
            {/* Always there, so nothing jumps when a book opens. */}
            <div
              data-fade-in
              aria-live="polite"
              className="min-h-24 pb-4 text-center"
            >
              {open && shelf.some(({ id }) => id === shownId) && (
                <>
                  <Caption
                    book={open}
                    position={ranked ? books.indexOf(open) + 1 : undefined}
                  />
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => onShowDetails(open)}
                    className="cursor-pointer px-3 py-2 text-xs tracking-widest text-muted uppercase transition-colors hover:text-foreground"
                  >
                    Details
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
    </div>
  );
}

function Caption({ book, position }: { book: ListBook; position?: number }) {
  const { year, pages } = useBookDetails(book, book.source);
  return (
    <>
      <p className="wrap-break-word">
        {position && (
          <span className="text-muted tabular-nums">{position}. </span>
        )}
        <bdi className="font-normal">{book.title}</bdi>{" "}
        <span className="text-sm text-muted tabular-nums">
          {formatYear(year)}
        </span>
      </p>
      <p className="mt-0.5 text-sm text-muted">
        <bdi>{book.authors.join(", ") || "Unknown author"}</bdi>
        {pages ? ` · ${pages} pages` : ""}
      </p>
    </>
  );
}

/** Starts a new shelf each time the next book doesn't fit. */
function fillShelves<Spine extends { thickness: number }>(
  spines: Spine[],
  width: number,
): Spine[][] {
  // Keep space for the open book. A phone is too narrow for that, so there the
  // books move sideways when one opens.
  const space =
    width < PHONE_WIDTH
      ? width - 2 * EDGE_FADE
      : width - COVER_WIDTH - 2 * OPEN_GAP;

  const shelves: Spine[][] = [];
  let used = Infinity;
  for (const spine of spines) {
    used += GAP + spine.thickness;
    if (used > space) {
      shelves.push([]);
      used = spine.thickness;
    }
    shelves[shelves.length - 1].push(spine);
  }
  return shelves;
}

/** The colours of each cover that has loaded, by its address. */
function useSpineColors(covers: (string | undefined)[]) {
  const [colors, setColors] = useState<Record<string, SpineColors>>({});
  const key = JSON.stringify(covers.filter((src) => src !== undefined));

  useEffect(() => {
    let active = true;
    for (const src of JSON.parse(key) as string[]) {
      loadSpineColors(src).then((found) => {
        if (active) setColors((current) => ({ ...current, [src]: found }));
      });
    }
    return () => {
      active = false;
    };
  }, [key]);

  return colors;
}
