"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { BookText } from "@/components/book-summary";
import { Icon } from "@/components/icon";
import { Poster } from "@/components/poster";
import type { View } from "@/components/view-toggle";
import { bookKey, type ListBook } from "@/lib/lists";

// Dragging within this distance of the window's edge scrolls the page.
const SCROLL_EDGE = 60;
const SCROLL_SPEED = 700; // pixels per second

const ARROW_STEPS: Record<string, number> = {
  ArrowUp: -1,
  ArrowLeft: -1,
  ArrowDown: 1,
  ArrowRight: 1,
};

/**
 * Books that can be removed, and reordered by dragging their handle or by
 * pressing the arrow keys on it.
 */
export function SortableBooks({
  books,
  ranked,
  view,
  onMove,
  onRemove,
}: {
  books: ListBook[];
  ranked: boolean;
  view: View;
  onMove: (key: string, index: number) => void;
  onRemove: (key: string) => void;
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [moved, setMoved] = useState("");

  // Runs on every frame of a drag, so it also works while the page scrolls
  // under a pointer that is held still.
  const followPointer = useEffectEvent((seconds: number) => {
    const { x, y } = pointerRef.current;
    const distance = SCROLL_SPEED * seconds;
    if (y < SCROLL_EDGE) window.scrollBy(0, -distance);
    if (y > window.innerHeight - SCROLL_EDGE) window.scrollBy(0, distance);

    const from = books.findIndex((book) => bookKey(book) === draggedKey);
    const boxes = Array.from(listRef.current?.children ?? [], (item) =>
      item.getBoundingClientRect(),
    );
    const to = boxes.findIndex(
      (box) =>
        y >= box.top &&
        y < box.bottom &&
        (view === "list" || (x >= box.left && x < box.right)),
    );
    if (from === -1 || to === -1 || to === from) return;

    // Rows can have different heights. Waiting until the pointer passes the
    // middle stops two rows from swapping back and forth.
    if (view === "list") {
      const middle = boxes[to].top + boxes[to].height / 2;
      if (to > from ? y < middle : y > middle) return;
    }
    onMove(bookKey(books[from]), to);
  });

  // The listeners are on the window because the handle itself moves around in
  // the page during a drag.
  useEffect(() => {
    if (draggedKey === null) return;

    // Measuring the time keeps the scrolling speed the same on every screen.
    let previous = performance.now();
    let frame = requestAnimationFrame(function onFrame(now) {
      followPointer(Math.max(0, now - previous) / 1000);
      previous = now;
      frame = requestAnimationFrame(onFrame);
    });
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener(
      "pointermove",
      (event) => {
        pointerRef.current = { x: event.clientX, y: event.clientY };
      },
      { signal },
    );
    const stop = () => setDraggedKey(null);
    window.addEventListener("pointerup", stop, { signal });
    window.addEventListener("pointercancel", stop, { signal });

    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
    };
  }, [draggedKey]);

  function handlePointerDown(event: PointerEvent, key: string) {
    if (event.button !== 0) return;
    pointerRef.current = { x: event.clientX, y: event.clientY };
    setDraggedKey(key);
  }

  function handleKeyDown(event: KeyboardEvent, index: number) {
    const step = ARROW_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const to = index + step;
    if (to < 0 || to >= books.length) return;
    onMove(bookKey(books[index]), to);
    setMoved(`${books[index].title} is now number ${to + 1}`);
  }

  const items = books.map((book, index) => {
    const key = bookKey(book);
    return {
      key,
      book,
      number: index + 1,
      handle: {
        type: "button" as const,
        title: "Drag to reorder",
        "aria-label": `Move ${book.title}, number ${index + 1} of ${books.length}. Use the arrow keys`,
        onPointerDown: (event: PointerEvent) => handlePointerDown(event, key),
        onKeyDown: (event: KeyboardEvent) => handleKeyDown(event, index),
      },
      remove: {
        type: "button" as const,
        title: "Remove",
        "aria-label": `Remove ${book.title}`,
        onClick: () => onRemove(key),
      },
    };
  });

  const grid = view === "grid";
  // touch-none lets a finger drag the handle instead of scrolling the page.
  const handleStyle =
    "flex shrink-0 cursor-grab touch-none items-center justify-center text-muted transition-colors hover:text-foreground active:cursor-grabbing";
  const removeStyle =
    "flex shrink-0 cursor-pointer items-center justify-center text-muted transition-colors hover:text-foreground";

  return (
    <div className={draggedKey === null ? "" : "cursor-grabbing select-none"}>
      <p role="status" className="sr-only">
        {moved}
      </p>
      <ol
        ref={listRef}
        data-line
        className={
          grid
            ? "grid grid-cols-3 content-start gap-x-4 gap-y-5 sm:grid-cols-4 md:grid-cols-5"
            : "divide-y divide-line rounded-xs border border-line"
        }
      >
        {items.map(({ key, book, number, handle, remove }) => (
          <li
            key={key}
            data-line
            className={
              grid
                ? `flex flex-wrap items-center justify-between gap-y-1 text-sm ${key === draggedKey ? "opacity-50" : ""}`
                : `flex items-stretch ${key === draggedKey ? "bg-foreground/5" : ""}`
            }
          >
            <button
              {...handle}
              data-fade-in
              className={`${handleStyle} ${grid ? "size-9" : "w-10 bg-foreground/5"}`}
            >
              <Icon name="grip" />
            </button>
            {/* As covers, "contents" puts what is inside straight in the <li>,
                where the cover goes first and fills the top line. */}
            <div
              className={
                grid
                  ? "contents"
                  : "flex min-w-0 flex-1 items-center gap-4 py-3 ps-4"
              }
            >
              {ranked && (
                <span
                  data-fade-in
                  className={`tabular-nums ${grid ? "" : "min-w-6 text-center text-muted"}`}
                >
                  {number}
                </span>
              )}
              <Poster
                src={book.cover}
                alt={grid ? book.title : ""}
                className={grid ? "order-first w-full" : "w-12 shrink-0"}
              />
              {!grid && <BookText book={book} />}
            </div>
            <button
              {...remove}
              data-fade-in
              className={`${removeStyle} ${grid ? "size-9" : "w-14"}`}
            >
              <Icon name="trash" />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
