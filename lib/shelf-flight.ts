import gsap from "gsap";

// Times are in seconds.
const TRAVEL_TIME = 0.7; // between a book's cover and its place on the shelf
// From cover to spine, or back. It happens in the middle of the way, so a book
// has finished turning before it settles.
const TURN_TIME = 0.5;
const TURN_START = (TRAVEL_TIME - TURN_TIME) / 2;
const PUSH_TIME = 0.3; // into the shelf, or out of it
// How long each book waits after the one before it. Books after the first few
// are usually off the screen, so they all leave together.
const WAIT = 0.04;
const WAITING_BOOKS = 12;
const EASE = "power2.inOut";
const TURN_EASE = "sine.inOut";

// How far in front of the shelf a book is before it is pushed in, in pixels.
const PUSH_DEPTH = 120;
// These two match the open book in components/motion/bookshelf.tsx.
const OPEN_DEPTH = 40;
const SIDE_SHADE = 0.5;
// Books this far above or below the screen don't have to fly, in pixels.
const UNSEEN_MARGIN = 200;
// Don't wait longer than this for a cover that is still loading.
const LONGEST_WAIT = 1500; // milliseconds

/** Where a book is, measured from its place on the shelf. */
type Pose = {
  x: number;
  y: number;
  z: number;
  scale: number;
  /** 0 when you see the spine, 1 when you see the cover. */
  facing: number;
  /** 1 for a real book, and almost 0 for one that is as flat as a picture. */
  depth: number;
};

// At exactly 0 the browser would not draw the book at all.
const FLAT = 0.001;
const CLOSED: Pose = { x: 0, y: 0, z: 0, scale: 1, facing: 0, depth: 1 };
const OPEN: Pose = { ...CLOSED, z: OPEN_DEPTH, facing: 1 };

type FlyingBook = ReturnType<typeof getParts> & {
  /** How the shelf itself shows the book. */
  rest: Pose;
  /** Where the book is now. GSAP changes the numbers and `draw` shows them. */
  pose: Pose;
};

export type Flight = { shelf: HTMLElement; books: FlyingBook[] };

/** Gets the books on a shelf ready to fly. */
export function prepareFlight(shelf: HTMLElement): Flight {
  const items = shelf.querySelectorAll<HTMLElement>("[data-book]");
  return {
    shelf,
    books: Array.from(items, (item) => {
      const isOpen = item.querySelector("[aria-pressed=true]") !== null;
      const rest = isOpen ? OPEN : CLOSED;
      return { ...getParts(item), rest, pose: { ...rest } };
    }),
  };
}

/**
 * A copy of the shelf with every book in the same place. React removes the real
 * shelf when the view changes, so the copy flies the books out of it.
 */
export function copyFlight({ shelf, books }: Flight): Flight {
  const copy = shelf.cloneNode(true) as HTMLElement;
  copy.inert = true;
  copy.ariaHidden = "true";
  copy.classList.add("absolute", "inset-x-0", "top-0");
  // Take over the turning from the shelf, so all books work the same way.
  for (const part of copy.querySelectorAll<HTMLElement>("[data-moves]")) {
    part.style.transform = "none";
  }
  drawImagesAtOnce(copy);

  const flight = prepareFlight(copy);
  flight.books.forEach((book, index) => {
    const { pose, width, thickness } = books[index];
    // The copy isn't on the page yet, so it has no size of its own.
    Object.assign(book, { rest: CLOSED, pose: { ...pose }, width, thickness });
  });
  draw(flight.books);
  return flight;
}

/** Puts every book where its cover is in the grid or list. */
export function startFromCovers(flight: Flight, covers: DOMRect[]) {
  flight.books.forEach((book, index) => {
    if (covers[index]) book.pose = getCoverPose(book, covers[index]);
  });
}

/** Flies the books from where they are into the shelf. */
export function flyIn(timeline: gsap.core.Timeline, flight: Flight) {
  const { shelf, books } = flight;
  const options = { ease: EASE };
  shelf.toggleAttribute("data-flying", true);
  drawImagesAtOnce(shelf);

  const unseen = books.filter((book) => isUnseen(book, book.pose, book.rest));
  for (const book of unseen) book.pose = { ...book.rest };
  const seen = books.filter((book) => !unseen.includes(book));
  draw(seen);

  // The edges of a shelf that is too wide for the screen.
  const edges = shelf.querySelectorAll("[data-edge]");
  if (edges.length > 0) {
    timeline.from(edges, { opacity: 0, duration: TRAVEL_TIME }, 0);
  }

  seen.forEach(({ pose, rest }, index) => {
    const start = Math.min(index, WAITING_BOOKS) * WAIT;
    const arrival = start + TRAVEL_TIME;
    const travel = { duration: TRAVEL_TIME, ...options };
    timeline.to(pose, { x: 0, y: 0, scale: 1, ...travel }, start);
    if (rest === OPEN) {
      timeline.to(pose, { z: OPEN_DEPTH, depth: 1, ...travel }, start);
      return;
    }
    timeline.to(pose, { z: PUSH_DEPTH, ...travel }, start);
    timeline.to(
      pose,
      { facing: 0, depth: 1, duration: TURN_TIME, ease: TURN_EASE },
      start + TURN_START,
    );
    timeline.to(pose, { z: 0, duration: PUSH_TIME, ...options }, arrival);
  });

  timeline.eventCallback("onUpdate", () => draw(seen));
  timeline.eventCallback("onComplete", () => {
    shelf.removeAttribute("data-flying");
    for (const { body, turn, hinge } of books) {
      body.style.transform = "";
      turn.style.transform = "";
      hinge.style.opacity = "";
    }
  });
}

/** Flies the books from where they are to their covers in the grid or list. */
export function flyOut(
  timeline: gsap.core.Timeline,
  flight: Flight,
  covers: HTMLElement[],
) {
  const { shelf, books } = flight;
  const options = { ease: EASE };
  shelf.toggleAttribute("data-flying", true);
  timeline.to(
    shelf.querySelectorAll("[data-line], [data-fade-in], [data-edge]"),
    { opacity: 0, duration: 0.3 },
    0,
  );

  // Measuring everything first is faster than measuring between changes.
  const targets = books.map(
    (book, index) =>
      covers[index] &&
      getCoverPose(book, covers[index].getBoundingClientRect()),
  );
  const unseen = books.map((book, index) =>
    isUnseen(book, book.pose, targets[index] ?? book.pose),
  );
  const seen = books.filter((_, index) => !unseen[index]);
  books.forEach(({ item, pose }, index) => {
    const cover = covers[index];
    const target = targets[index];
    item.style.visibility = unseen[index] ? "hidden" : "";
    if (!cover || !target) return;
    if (unseen[index]) {
      Object.assign(pose, target);
      return;
    }
    cover.style.visibility = "hidden";

    let start = Math.min(seen.indexOf(books[index]), WAITING_BOOKS) * WAIT;
    // Only a book that is in the shelf has to be pulled out first.
    if (pose.facing === 0) {
      timeline.to(
        pose,
        { z: PUSH_DEPTH, duration: PUSH_TIME, ...options },
        start,
      );
      start += PUSH_TIME;
    }
    const { x, y, z, scale, facing, depth } = target;
    timeline.to(
      pose,
      { x, y, z, scale, duration: TRAVEL_TIME, ...options },
      start,
    );
    timeline.to(
      pose,
      { facing, depth, duration: TURN_TIME, ease: TURN_EASE },
      start + TURN_START,
    );
    timeline.call(
      () => {
        cover.style.visibility = "";
        whenLoaded(cover).then(() =>
          gsap.to(item, { opacity: 0, duration: 0.15 }),
        );
      },
      undefined,
      start + TRAVEL_TIME,
    );
  });

  timeline.eventCallback("onUpdate", () => draw(seen));
}

/** Resolves when the copy is no longer needed to hide covers that are loading. */
export async function whenLoaded(...covers: HTMLElement[]) {
  const loading = covers.map((cover) => {
    const image = cover.querySelector("img");
    return image?.complete === false ? image.decode().catch(() => {}) : null;
  });
  const limit = new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT));
  await Promise.race([Promise.all(loading), limit]);
}

/** The pose that puts a book's cover exactly over a box on the screen. */
function getCoverPose(book: FlyingBook, box: DOMRect): Pose {
  const place = book.item.getBoundingClientRect();
  // A shelf is drawn smaller when it doesn't fit on the screen.
  const shelfScale = place.width / book.thickness;
  return {
    x: (box.left - place.left) / shelfScale,
    y: (box.top - place.top) / shelfScale,
    z: 0,
    scale: box.width / (book.width * shelfScale),
    facing: 1,
    depth: FLAT,
  };
}

/** Whether a book stays above or below the screen on its whole way. */
function isUnseen({ item }: FlyingBook, from: Pose, to: Pose) {
  const { top, height } = item.getBoundingClientRect();
  const tops = [top + from.y, top + to.y];
  return (
    tops.every((y) => y > window.innerHeight + UNSEEN_MARGIN) ||
    tops.every((y) => y + height < -UNSEEN_MARGIN)
  );
}

/** The parts of a book in components/motion/bookshelf.tsx, and its size. */
function getParts(item: HTMLElement) {
  const find = (name: string) => item.querySelector<HTMLElement>(name)!;
  return {
    item,
    body: find("[data-body]"),
    turn: find("[data-turn]"),
    coverShade: find("[data-front] > [data-shade]"),
    spineShade: find("[data-spine] > [data-shade]"),
    hinge: find("[data-hinge]"),
    width: find("[data-front]").offsetWidth,
    thickness: item.offsetWidth,
  };
}

function draw(books: FlyingBook[]) {
  for (const book of books) {
    const { pose, rest, width, thickness } = book;
    book.body.style.transform = `translate3d(${pose.x}px, ${pose.y}px, ${pose.z - rest.z * pose.depth}px) scale3d(${pose.scale}, ${pose.scale}, ${pose.depth})`;

    // The book turns around its own middle. The shift keeps the cover level
    // with the spines, the same as when the shelf opens a book.
    const turned = pose.facing - rest.facing;
    const shift = (turned * (width - thickness)) / 2;
    book.turn.style.transformOrigin = `${thickness / 2}px 50% ${-width / 2}px`;
    book.turn.style.transform = `translate3d(${shift}px, 0, ${shift}px) rotateY(${turned * -90}deg)`;

    // A side is darker when it is turned away from you.
    book.coverShade.style.opacity = String(SIDE_SHADE * (1 - pose.facing));
    book.spineShade.style.opacity = String(SIDE_SHADE * pose.facing);
    // A picture has no fold next to the spine.
    book.hinge.style.opacity = String(pose.depth);
  }
}

/** Stops covers that have loaded from being empty for the first moment. */
function drawImagesAtOnce(shelf: HTMLElement) {
  for (const image of shelf.querySelectorAll("img")) image.decoding = "sync";
}
