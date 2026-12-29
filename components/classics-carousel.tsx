import Image from "next/image";
import { useLayoutEffect, useRef } from "react";
import { CLASSICS } from "@/lib/classics";
import { getHomeCoverUrl } from "@/lib/cover-url";

/** The books that are on the screen first: the middle one and its neighbours. */
export const FIRST_ROW_BOOKS = [0, 1, CLASSICS.length - 1];

// The row holds the same books three times. It always goes back to the middle
// ones, so there are more books on both sides and it never ends.
const COPIES = [0, 1, 2];

/**
 * The homepage books on a phone: an endless arc to swipe through. The book in
 * the middle is sharp, and the others tilt, fade and blur. All of that is CSS:
 * see `over-the-arc` in globals.css. Only older phones need moveOverTheArc.
 */
export function ClassicsCarousel({
  shown,
}: {
  /** False on wide screens, where the row is hidden, and on the server. */
  shown: boolean;
}) {
  const rowRef = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row || !shown) return;
    const stopArc = moveOverTheArc(row);
    const stopLoop = keepInMiddle(row);
    return () => {
      stopArc();
      stopLoop();
    };
  }, [shown]);

  return (
    // The space at both ends lets the first and last book reach the middle.
    <ul
      ref={rowRef}
      aria-label="Classics"
      className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain px-[calc(50%-var(--cover)/2)] pt-8 pb-14 [--cover:min(58vw,17rem,27svh)]"
    >
      {COPIES.slice(0, shown ? undefined : 1).map((copy) =>
        CLASSICS.map(({ id, title, cover }, index) => (
          <li
            key={`${copy}-${id}`}
            aria-hidden={copy > 0} // Read every title only once.
            className="w-(--cover) shrink-0 snap-center"
          >
            <Image
              src={getHomeCoverUrl(cover)}
              unoptimized // It already is.
              alt={title}
              width={200}
              height={300}
              // Lazy pictures don't load while the row is hidden. Wide screens
              // need the first ones too.
              loading={
                shown || FIRST_ROW_BOOKS.includes(index) ? "eager" : "lazy"
              }
              draggable={false}
              className="over-the-arc aspect-2/3 w-full object-cover"
            />
          </li>
        )),
      )}
    </ul>
  );
}

/**
 * Tells each book how far it is over the arc, in browsers where CSS can't find
 * that out by itself (such as Safari before version 26). Returns a function that
 * stops it.
 */
function moveOverTheArc(row: HTMLElement) {
  if (CSS.supports("animation-timeline: view(inline)")) return () => {};

  const books = Array.from(row.children) as HTMLElement[];
  function update() {
    const { right, width } = row.getBoundingClientRect();
    // Measure every book first and change them after. Taking turns would make
    // the browser calculate the whole page again for each book.
    const boxes = books.map((book) => book.getBoundingClientRect());
    boxes.forEach((box, index) => {
      // 0 when it comes in on the right, 1 when it has left on the left.
      const progress = (right - box.left) / (width + box.width);
      const arc = Math.min(1, Math.max(0, progress));
      books[index].style.setProperty("--arc", arc.toFixed(3));
    });
  }

  update();
  row.addEventListener("scroll", update, { passive: true });
  const observer = new ResizeObserver(update); // such as turning the phone
  observer.observe(row);
  return () => {
    row.removeEventListener("scroll", update);
    observer.disconnect();
  };
}

/**
 * Jumps from the first or last copy of the books to the same book in the middle
 * copy. They look the same, so nobody sees it. Returns a function that stops it.
 */
function keepInMiddle(row: HTMLElement) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let touching = false;

  function jump() {
    const left = (index: number) =>
      row.children[index].getBoundingClientRect().left;
    const book = Math.round(row.scrollLeft / (left(1) - left(0)));
    const copy = Math.floor(book / CLASSICS.length);
    const copyWidth = left(CLASSICS.length) - left(0);
    if (copy !== 1) {
      row.scrollBy({ left: (1 - copy) * copyWidth, behavior: "instant" });
    }
  }

  // Jumping while the row still moves would stop it, so wait until it rests and
  // no finger is on it.
  function jumpLater() {
    clearTimeout(timer);
    if (!touching) timer = setTimeout(jump, 120);
  }
  function handleTouch(event: TouchEvent) {
    touching = event.touches.length > 0;
    jumpLater();
  }

  jump();
  const controller = new AbortController();
  const options = { passive: true, signal: controller.signal };
  row.addEventListener("scroll", jumpLater, options);
  row.addEventListener("touchstart", handleTouch, options);
  row.addEventListener("touchend", handleTouch, options);
  row.addEventListener("touchcancel", handleTouch, options);
  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}
