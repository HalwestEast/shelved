"use client";
// beui.dev/components/motion/bookshelf
// Changed for Shelved: `mark` on the spine, titles in any writing direction, more
// room for authors, the open book stays clear of the faded edges, a closing book
// stays in front even when a book on another shelf is opened, nothing slides when
// the page opens, and a click on the open book can do something else than close
// it. A click beside the books closes it then.

import {
  animate,
  type MotionValue,
  motion,
  type Transition,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { type BookSounds, createBookSounds } from "@/lib/book-sounds";
import { EASE_OUT, SPRING_MOUSE } from "@/lib/ease";
import { useCoverLight } from "@/lib/hooks/use-cover-light";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useHydratedReducedMotion } from "@/lib/hooks/use-hydrated";
import { useMessages } from "@/lib/i18n";
import { capturePointer, releasePointer, TOUCH_GESTURE_CLASS } from "@/lib/touch";
import { cn } from "@/lib/utils";

/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const bookshelfMessages = {
  label: "Bookshelf",
  book: "{title}",
  bookWithAuthor: "{title} by {author}",
};

export type BookshelfMessages = typeof bookshelfMessages;

export type BookshelfBook = {
  /** Unique key for the book, used in `value` and `onValueChange`. */
  id: string;
  /** Title printed on the spine and typeset cover, and the book's accessible name. */
  title: string;
  /** Author printed on the spine and cover and added to the accessible name. */
  author?: string;
  /** Cloth color of the spine and cover. Any CSS color. */
  color: string;
  /** Text color on the spine and cover. Defaults to black or white, picked
   * from `color` when it is a hex value, else white. */
  textColor?: string;
  /** Front cover image. Without one, the cover is typeset from the title and author. */
  coverImage?: string;
  /** Spine width in px. */
  thickness?: number;
  /** Short text at the foot of the spine, such as the book's position. */
  mark?: string;
};

export interface BookshelfProps {
  /** Books on the shelf, in order. */
  books: BookshelfBook[];
  /** Id of the open book, or null. Pass to control the shelf. */
  value?: string | null;
  /** Id of the book open at first when uncontrolled. Default: null */
  defaultValue?: string | null;
  /** Called with the book id, or `null` when it closes, when the open book changes. */
  onValueChange?: (id: string | null) => void;
  /** Called when the open book is clicked. Without this, the click closes it. */
  onOpenBookClick?: (id: string) => void;
  /** Whether the open book can be put back without opening another one. */
  closable?: boolean;
  /** Book height in px. */
  height?: number;
  /** Cover width as a fraction of the height. */
  coverRatio?: number;
  /** Space between closed books in px. */
  gap?: number;
  /** Extra space on each side of the open book in px. */
  openGap?: number;
  /** Tilt the open cover toward the mouse. Mouse only, off with reduced motion. */
  tilt?: boolean;
  /** Play a slide as a book comes out or goes back, and a soft tap as the
   * mouse runs along the spines. Default false. */
  sound?: boolean;
  /** Override any built-in string. */
  labels?: Partial<BookshelfMessages>;
  /** Classes merged onto the root element. */
  className?: string;
}

// A book turning in 3D reads as a physical object, so it gets a little more
// time than a UI transition. EASE_OUT front-loads most of each move.
// Opening pulls the book forward first and turns it a beat later; closing
// turns it back first and pushes it in a beat later, so the exit mirrors the
// entry.
const PULL = { duration: 0.42, ease: EASE_OUT };
const TURN = { duration: 0.5, ease: EASE_OUT };
const LAG = 0.08;
const INSTANT = { duration: 0 };
const FADE = { duration: 0.2, ease: EASE_OUT };

const DEFAULT_THICKNESS = 40;
const PERSPECTIVE = 1600;
// How far the open book comes toward the viewer, past the spines.
const PULL_DEPTH = 40;
// Hover: a finger hooks the top of the spine, lifts it and tips it out a little.
const HOVER_LIFT = 8;
const HOVER_DEPTH = 10;
const HOVER_TIP = 5;
// Largest cursor tilt of the open cover, in degrees.
const MAX_TILT = 6;
// Shade at the far end of a turn: a face turned side-on to the viewer.
const SIDE_SHADE = 0.5;
// A drag starts after this many px sideways, so a tap stays a tap.
const DRAG_SLOP = 6;
// How far a released drag keeps gliding: velocity (px/s) times this.
const FLING = 0.22;
// Past either end, the row follows the finger at this fraction.
const RUBBER = 0.3;
// Width of the fade at each edge. The mask on the shelf uses the same number.
const EDGE_FADE = 28;

function readableText(color: string) {
  const hex = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (!hex) return "#ffffff";
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;
  const [r, g, b] = [0, 2, 4].map(
    (i) => Number.parseInt(full.slice(i, i + 2), 16) / 255,
  );
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55 ? "#1c1917" : "#fafaf9";
}

type Layout = { slots: number[]; width: number };

function layoutShelf(
  books: BookshelfBook[],
  openIndex: number,
  cover: number,
  gap: number,
  openGap: number,
): Layout {
  const slots: number[] = [];
  let x = 0;
  books.forEach((book, i) => {
    const open = i === openIndex;
    if (i > 0) x += open || i - 1 === openIndex ? openGap : gap;
    slots.push(x);
    x += open ? cover : (book.thickness ?? DEFAULT_THICKNESS);
  });
  return { slots, width: x };
}

// The focus outline is drawn on the book's faces, so it follows the 3D book
// rather than the flat hit button that holds focus.
const FOCUS_RING =
  "group-has-[button:focus-visible]:outline-2 group-has-[button:focus-visible]:outline-offset-2 group-has-[button:focus-visible]:outline-ring";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function Bookshelf({
  books,
  value,
  defaultValue = null,
  onValueChange,
  onOpenBookClick,
  closable = true,
  height = 300,
  coverRatio = 0.68,
  gap = 3,
  openGap = 16,
  tilt = true,
  sound = false,
  labels,
  className,
}: BookshelfProps) {
  const t = useMessages("bookshelf", bookshelfMessages, labels);
  const reduce = useReducedMotion() ?? false;
  const canHover = useHoverCapable();

  // Created on first use, so a silent shelf never touches Web Audio.
  const soundsRef = useRef<BookSounds | null>(null);
  const sounds = useCallback(() => {
    if (!sound) return null;
    soundsRef.current ??= createBookSounds();
    return soundsRef.current;
  }, [sound]);
  useEffect(
    () => () => {
      soundsRef.current?.dispose();
      soundsRef.current = null;
    },
    [],
  );

  const [uncontrolled, setUncontrolled] = useState<string | null>(defaultValue);
  const openId = value !== undefined ? value : uncontrolled;
  const openIndex = books.findIndex((b) => b.id === openId);

  // The book that just closed keeps painting above its neighbours until it
  // is back on the shelf, so it never slips under them mid-turn.
  const [closingId, setClosingId] = useState<string | null>(null);
  const [lastOpenId, setLastOpenId] = useState(openId);
  if (openId !== lastOpenId) {
    setLastOpenId(openId);
    setClosingId(lastOpenId);
  }

  const setOpen = (id: string | null) => {
    if (id === openId || (id === null && !closable)) return;
    if (value === undefined) setUncontrolled(id);
    onValueChange?.(id);
    // A switch plays only the new book's slide; two at once is noise.
    if (id === null) sounds()?.push();
    else sounds()?.pull();
  };

  const cover = Math.round(height * coverRatio);
  const closed = layoutShelf(books, -1, cover, gap, openGap);
  const shelf = layoutShelf(books, openIndex, cover, gap, openGap);

  // Fit the closed shelf to the container; an open book that no longer fits
  // pans the row so it stays in view.
  const frameRef = useRef<HTMLDivElement>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    setFrameWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) =>
      setFrameWidth(entry.contentRect.width),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = frameWidth ? Math.min(1, frameWidth / closed.width) : 1;
  const visible = frameWidth ? frameWidth / fit : shelf.width;
  // Static per width, so the fade doesn't pop in and out as books open.
  const canOverflow =
    frameWidth > 0 && closed.width + cover + 2 * openGap > visible;
  // The ends of the row stop before the fade, so it never covers an open book.
  const inset = canOverflow ? EDGE_FADE / fit : 0;
  const overflowing = openIndex >= 0 && shelf.width + 2 * inset > visible;
  const rowMin = visible / 2 - inset - shelf.width;
  const rowMax = -visible / 2 + inset;

  let rowX = -shelf.width / 2;
  if (overflowing) {
    const center = shelf.slots[openIndex] + cover / 2;
    rowX = clamp(-center, rowMin, rowMax);
  }

  // Swipe (or scroll sideways) to see books cut off by the edges. The pan
  // rides on top of the automatic centring and resets when a book opens.
  const pan = useMotionValue(0);
  const panMin = overflowing ? rowMin - rowX : 0;
  const panMax = overflowing ? rowMax - rowX : 0;
  const panRange = useRef({ min: panMin, max: panMax, fit });
  useLayoutEffect(() => {
    panRange.current = { min: panMin, max: panMax, fit };
  });

  useEffect(() => {
    // Re-centre on every open, close or switch; the row's own move runs on
    // the same timing, so the two read as one.
    void openId;
    if (pan.get() === 0) return;
    const controls = animate(pan, 0, reduce ? INSTANT : TURN);
    return () => controls.stop();
  }, [openId, pan, reduce]);

  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    pan: number;
    dragging: boolean;
    lastX: number;
    lastT: number;
    vx: number;
  } | null>(null);
  const swallowClick = useRef(false);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    swallowClick.current = false;
    // Browsers only start audio from a gesture; unlock it on the first press.
    sounds()?.prepare();
    if (!overflowing) return;
    pan.stop();
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      pan: pan.get(),
      dragging: false,
      lastX: e.clientX,
      lastT: performance.now(),
      vx: 0,
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.dragging) {
      if (Math.abs(dx) < DRAG_SLOP || Math.abs(dx) < Math.abs(e.clientY - d.y)) {
        return;
      }
      d.dragging = true;
      capturePointer(e.currentTarget, e.pointerId);
    }
    const { min, max, fit: scale } = panRange.current;
    const raw = d.pan + dx / scale;
    const over = raw > max ? raw - max : raw < min ? raw - min : 0;
    pan.set(raw - over + over * RUBBER);
    const now = performance.now();
    const dt = now - d.lastT;
    if (dt > 0) d.vx = ((e.clientX - d.lastX) / dt) * 1000;
    d.lastX = e.clientX;
    d.lastT = now;
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.dragging) return;
    releasePointer(e.currentTarget, e.pointerId);
    swallowClick.current = true;
    const { min, max, fit: scale } = panRange.current;
    const target = clamp(pan.get() + (d.vx * FLING) / scale, min, max);
    if (reduce) pan.set(target);
    else animate(pan, target, TURN);
  };

  const onWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (!overflowing || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    pan.stop();
    const { min, max, fit: scale } = panRange.current;
    pan.set(clamp(pan.get() - e.deltaX / scale, min, max));
  };

  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const index = buttonsRef.current.indexOf(e.target as HTMLButtonElement);
    if (index < 0) return;
    let next = index;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = index + 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = index - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = books.length - 1;
    else if (e.key === "Escape" && openId !== null) {
      e.preventDefault();
      setOpen(null);
      return;
    } else return;
    e.preventDefault();
    next = clamp(next, 0, books.length - 1);
    buttonsRef.current[next]?.focus();
    // Browsing with a book open keeps one open, like pulling the next one out.
    if (openId !== null) setOpen(books[next].id);
  };

  const [hoverId, setHoverId] = useState<string | null>(null);
  // Neighbours make room as the open book turns, so they share its lag.
  const slide = reduce
    ? INSTANT
    : { ...TURN, delay: openIndex >= 0 ? LAG : 0 };

  return (
    <div
      ref={frameRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onWheel={onWheel}
      onClickCapture={(e) => {
        // A swipe that ends on a book must not open it.
        if (!swallowClick.current) return;
        swallowClick.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
      onClick={(e) => {
        const onBook = (e.target as Element).closest("button") !== null;
        if (!onBook && openIndex >= 0) setOpen(null);
      }}
      className={cn(
        // clip-path only hides the books past the edges. overflow-clip also keeps
        // them from making the page wider.
        "relative w-full touch-pan-y overflow-clip [clip-path:inset(0)]",
        TOUCH_GESTURE_CLASS,
        // Books cut by the edge fade out, so the row reads as continuing.
        canOverflow &&
          "[mask-image:linear-gradient(90deg,transparent,#000_28px,#000_calc(100%-28px),transparent)]",
        // Books that fly in or out have to be seen outside the shelf.
        "in-data-flying:overflow-visible in-data-flying:[clip-path:none] in-data-flying:[mask-image:none]",
        className,
      )}
      // Room above and below for the open book coming forward.
      style={{ height: (height + 64) * fit }}
    >
      <div
        className="absolute top-1/2 left-1/2"
        style={{
          width: 0,
          height,
          marginTop: -height / 2,
          transform: `scale(${fit})`,
        }}
      >
        {/* Flat on purpose: each book is its own 3D scene, painted in z-index
            order, so an open book always sits in front of its neighbours.
            The vanishing point is the centre of the frame. */}
        <ul
          aria-label={t("label")}
          onKeyDown={onKeyDown}
          className="absolute top-0 left-0 m-0 w-0 list-none p-0"
          style={{
            height,
            perspective: PERSPECTIVE,
            perspectiveOrigin: "0 50%",
          }}
        >
          {/* Wait for the width, or the row would first be drawn in the middle
              and then slide to its real place. */}
          {frameWidth > 0 && books.map((book, i) => (
            <Book
              key={book.id}
              book={book}
              name={
                book.author
                  ? t("bookWithAuthor", { title: book.title, author: book.author })
                  : t("book", { title: book.title })
              }
              x={rowX + shelf.slots[i]}
              slide={slide}
              pan={pan}
              open={i === openIndex}
              closing={book.id === closingId}
              hovered={canHover && hoverId === book.id}
              tilt={tilt && canHover}
              reduce={reduce}
              height={height}
              cover={cover}
              buttonRef={(el) => {
                buttonsRef.current[i] = el;
              }}
              hasDetails={onOpenBookClick !== undefined}
              onToggle={() => {
                if (i !== openIndex) setOpen(book.id);
                else if (onOpenBookClick) onOpenBookClick(book.id);
                else setOpen(null);
              }}
              onHover={(over) => {
                setHoverId((id) => (over ? book.id : id === book.id ? null : id));
                if (over && i !== openIndex) sounds()?.tap();
              }}
              onSettled={() =>
                setClosingId((id) => (id === book.id ? null : id))
              }
            />
          ))}
        </ul>
      </div>
      {/* The mask would cut off flying books. Until they land, these two strips
          in the colour of the page fade the edges instead. */}
      {canOverflow && (
        <>
          <span
            data-edge
            className="pointer-events-none absolute inset-y-0 -left-6 hidden w-13 bg-linear-to-r from-background from-[24px] to-transparent in-data-flying:block"
          />
          <span
            data-edge
            className="pointer-events-none absolute inset-y-0 -right-6 hidden w-13 bg-linear-to-l from-background from-[24px] to-transparent in-data-flying:block"
          />
        </>
      )}
    </div>
  );
}

function Book({
  book,
  name,
  x,
  slide,
  pan,
  open,
  closing,
  hovered,
  tilt,
  reduce,
  height,
  cover,
  buttonRef,
  hasDetails,
  onToggle,
  onHover,
  onSettled,
}: {
  book: BookshelfBook;
  name: string;
  x: number;
  slide: Transition;
  pan: MotionValue<number>;
  open: boolean;
  closing: boolean;
  hovered: boolean;
  tilt: boolean;
  reduce: boolean;
  height: number;
  cover: number;
  buttonRef: (el: HTMLButtonElement | null) => void;
  hasDetails: boolean;
  onToggle: () => void;
  onHover: (over: boolean) => void;
  onSettled: () => void;
}) {
  const hideShades = useHydratedReducedMotion();
  const thickness = book.thickness ?? DEFAULT_THICKNESS;
  const text = book.textColor ?? readableText(book.color);
  const turned = open && !reduce;
  const lifted = hovered && !open && !reduce;
  // Offset that keeps the turned book's cover inside its slot and level with
  // the spines: the box turns around its middle, then shifts by this much.
  const turn = (cover - thickness) / 2;

  // Each face darkens as it turns side-on to the viewer and lights up as it
  // comes round to face them, tied to the angle so it stays in step when a
  // turn is interrupted.
  const angle = useMotionValue(turned ? -90 : 0);
  const coverShade = useTransform(angle, [-90, 0], [0, SIDE_SHADE]);
  const spineShade = useTransform(angle, [-90, 0], [SIDE_SHADE, 0]);

  // Paint order follows the turn. While the cover is more than half turned
  // toward the viewer the book is in front of its neighbours, so it paints
  // over them (the open book over a closing one). Once it is side-on again,
  // its cover runs back into the shelf; books left of centre show that side
  // face, and it must stay behind the next spine instead of painting across
  // it.
  const frontZ = useTransform(angle, (a) => (a < -45 ? 3 : 1));
  const backZ = useTransform(angle, (a) => (a < -45 ? 2 : 1));
  // Reduced motion never turns: the flat open cover simply sits on top.
  const zIndex = reduce ? (open ? 3 : 1) : open ? frontZ : closing ? backZ : 1;

  const tiltX = useSpring(0, SPRING_MOUSE);
  const tiltY = useSpring(0, SPRING_MOUSE);
  const canTilt = tilt && turned;
  useEffect(() => {
    if (canTilt) return;
    tiltX.set(0);
    tiltY.set(0);
  }, [canTilt, tiltX, tiltY]);

  // The open cover also has the light of the books on the homepage.
  const { moveLight, hideLight } = useCoverLight();
  useEffect(() => {
    if (!open) hideLight();
  }, [open, hideLight]);

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const front = e.currentTarget
      .closest("[data-book]")
      ?.querySelector<HTMLElement>("[data-front]");
    if (open && front) moveLight(front, e);
    if (!canTilt || e.pointerType !== "mouse") return;
    // The hit button lies flat over the open cover, so its box is the cover's.
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const px = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const py = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    tiltY.set((px - 0.5) * 2 * MAX_TILT);
    tiltX.set((0.5 - py) * 2 * MAX_TILT);
  };

  return (
    // lib/shelf-flight.ts finds the parts of a book by their data attributes.
    <motion.li
      data-book
      className="group absolute top-0 left-0 [transform-style:preserve-3d]"
      style={{ width: thickness, height, zIndex }}
      initial={false}
      animate={{ x }}
      transition={slide}
    >
      <motion.span
        className="absolute inset-0 block [transform-style:preserve-3d]"
        style={{ x: pan }}
      >
        {/* The book is picture only. A browser hit-tests a 3D-turned cover
            only inside its parent's box, which is the spine's, so the open
            cover would ignore most clicks. A flat button over the book's
            footprint (spine closed, cover open) takes the input instead. */}
        <span
          aria-hidden
          data-body
          className="pointer-events-none absolute inset-0 block origin-top-left [transform-style:preserve-3d]"
        >
          <span
            data-turn
            className="absolute inset-0 block [transform-style:preserve-3d]"
          >
          {/* Pull: off the shelf toward the viewer, or a lift and tip on hover. */}
          <motion.span
            data-moves
            className="absolute top-0 left-0 block [transform-style:preserve-3d]"
            style={{
              width: thickness,
              height,
              // Tips on the front-bottom edge, like a book hooked by its top.
              transformOrigin: "50% 100% 0",
            }}
            initial={false}
            animate={{
              y: lifted ? -HOVER_LIFT : 0,
              z: turned ? PULL_DEPTH : lifted ? HOVER_DEPTH : 0,
              rotateX: lifted ? -HOVER_TIP : 0,
            }}
            transition={
              reduce ? INSTANT : { ...PULL, delay: closing && !open ? LAG : 0 }
            }
            onAnimationComplete={() => {
              if (closing && !open) onSettled();
            }}
          >
            {/* Tilt: the open cover leans toward the mouse. */}
            <motion.span
              data-moves
              className="absolute top-0 left-0 block [transform-style:preserve-3d]"
              style={{
                width: thickness,
                height,
                rotateX: tiltX,
                rotateY: tiltY,
                transformOrigin: `${cover / 2}px 50% 0`,
              }}
            >
              {/* Turn: spine to cover, around the middle of the book. */}
              <motion.span
                data-moves
                className="absolute top-0 left-0 block [transform-style:preserve-3d]"
                style={{
                  width: thickness,
                  height,
                  transformOrigin: `${thickness / 2}px 50% ${-cover / 2}px`,
                }}
                initial={false}
                animate={{
                  x: turned ? turn : 0,
                  z: turned ? turn : 0,
                  rotateY: turned ? -90 : 0,
                }}
                transition={reduce ? INSTANT : { ...TURN, delay: open ? LAG : 0 }}
                onUpdate={(latest) => {
                  const value = Number.parseFloat(String(latest.rotateY));
                  if (!Number.isNaN(value)) angle.set(value);
                }}
              >
                <Spine
                  book={book}
                  text={text}
                  thickness={thickness}
                  height={height}
                  hidden={open && reduce}
                  shade={hideShades ? null : spineShade}
                />
                <Cover
                  book={book}
                  text={text}
                  thickness={thickness}
                  width={cover}
                  height={height}
                  reduce={reduce}
                  open={open}
                  shade={hideShades ? null : coverShade}
                />
              </motion.span>
            </motion.span>
          </motion.span>
          </span>
        </span>
        <button
          ref={buttonRef}
          type="button"
          aria-label={name}
          aria-pressed={open}
          aria-haspopup={open && hasDetails ? "dialog" : undefined}
          onClick={onToggle}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") onHover(true);
          }}
          onPointerLeave={() => {
            onHover(false);
            hideLight();
            tiltX.set(0);
            tiltY.set(0);
          }}
          onPointerMove={onPointerMove}
          className="absolute top-0 left-0 cursor-pointer border-0 bg-transparent p-0 outline-none"
          style={{ width: open ? cover : thickness, height }}
        />
      </motion.span>
    </motion.li>
  );
}

function Shade({ opacity }: { opacity: MotionValue<number> | null }) {
  if (!opacity) return null;
  return (
    <motion.span
      data-shade
      className="pointer-events-none absolute inset-0 bg-black"
      style={{ opacity }}
    />
  );
}

function Spine({
  book,
  text,
  thickness,
  height,
  hidden,
  shade,
}: {
  book: BookshelfBook;
  text: string;
  thickness: number;
  height: number;
  hidden: boolean;
  shade: MotionValue<number> | null;
}) {
  return (
    <motion.span
      data-spine
      className={cn(
        "absolute top-0 left-0 flex flex-col items-center overflow-hidden rounded-[2px] py-3 transition-colors [backface-visibility:hidden]",
        FOCUS_RING,
      )}
      style={{ width: thickness, height, backgroundColor: book.color, color: text }}
      initial={false}
      animate={{ opacity: hidden ? 0 : 1 }}
      transition={FADE}
    >
      {/* Rounded cloth: a dark rim on each edge and a soft highlight. The thin
          light line keeps dark books apart when they stand side by side. */}
      <span className="pointer-events-none absolute inset-0 rounded-[2px] inset-ring inset-ring-white/12 bg-[linear-gradient(90deg,rgba(0,0,0,0.28),rgba(255,255,255,0.14)_28%,rgba(255,255,255,0)_55%,rgba(0,0,0,0.22))]" />
      <span className="pointer-events-none absolute inset-x-0 top-2 h-px bg-current opacity-30" />
      <span className="pointer-events-none absolute inset-x-0 bottom-2 h-px bg-current opacity-30" />
      {book.author ? (
        <span
          dir="auto"
          className="relative min-h-0 overflow-hidden text-ellipsis whitespace-nowrap font-sans text-[11px] uppercase tracking-[0.14em] opacity-90 [writing-mode:vertical-rl]"
        >
          {book.author}
        </span>
      ) : null}
      <span
        dir="auto"
        className="relative mt-3 max-h-[70%] shrink-0 overflow-hidden text-ellipsis whitespace-nowrap font-serif text-sm leading-none [writing-mode:vertical-rl]"
      >
        {book.title}
      </span>
      {book.mark ? (
        <span className="relative mt-auto pt-2 font-sans text-[11px] leading-none tabular-nums opacity-90">
          {book.mark}
        </span>
      ) : null}
      <Shade opacity={shade} />
    </motion.span>
  );
}

function Cover({
  book,
  text,
  thickness,
  width,
  height,
  reduce,
  open,
  shade,
}: {
  book: BookshelfBook;
  text: string;
  thickness: number;
  width: number;
  height: number;
  reduce: boolean;
  open: boolean;
  shade: MotionValue<number> | null;
}) {
  // Closed, the cover runs back from the spine's right edge into the shelf,
  // facing right: books left of centre show it, books right of centre hide
  // its back face. With reduced motion the book never turns: the cover lies
  // flat and fades in over the spine instead. The transform is a plain style,
  // which hydration doesn't correct, so it waits for the hydrated value.
  const flat = useHydratedReducedMotion();
  return (
    <motion.span
      data-front
      className={cn(
        "absolute top-0 left-0 flex flex-col justify-between overflow-hidden rounded-r-[3px] rounded-l-[2px] p-5 text-left [backface-visibility:hidden]",
        FOCUS_RING,
      )}
      style={{
        width,
        height,
        backgroundColor: book.color,
        color: text,
        transformOrigin: "0 50%",
        transform: flat ? "none" : `translateX(${thickness}px) rotateY(90deg)`,
      }}
      initial={false}
      animate={{ opacity: reduce && !open ? 0 : 1 }}
      transition={FADE}
    >
      {book.coverImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- the list page passes an address that Next.js already made small.
        <img
          src={book.coverImage}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <>
          <span
            dir="auto"
            className="relative line-clamp-4 font-serif text-xl leading-tight"
          >
            {book.title}
          </span>
          {book.author ? (
            <span className="relative font-sans text-[11px] uppercase tracking-[0.14em] opacity-75">
              {book.author}
            </span>
          ) : null}
        </>
      )}
      {/* Hinge: the board folds into the spine a few px in from the edge. */}
      <span
        data-hinge
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.35),rgba(255,255,255,0.1)_3%,rgba(0,0,0,0.12)_5%,rgba(0,0,0,0)_9%)]"
      />
      <Shade opacity={shade} />
    </motion.span>
  );
}
