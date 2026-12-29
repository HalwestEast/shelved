import { CLASSICS } from "@/lib/classics";
import { getHomeCoverUrl } from "@/lib/cover-url";
import { createRandom } from "@/lib/random";

// Where the books of the homepage wheel are. Both the still pictures that show
// first and the 3D wheel use this, so that nobody sees the change between them.

// Numbers to play with.
const RADIUS = 5; // size of the wheel
const BOOK_HEIGHT = 2.5; // size of a book
const BACK_SIZE = 0.72; // size of a book at the back, on top of the perspective
const BACK_BLUR = 0.09; // how blurry books at the back are (0 = sharp)
const BACK_FADE = 0.7; // how faded books at the back are (0 to 1)
const UNEVEN = 0.08; // how uneven the wheel's edge is (0 = a perfect circle)
const SEED = 7; // another number gives another arrangement
export const TEXT_SPACE = 0.42; // how much of the width stays free for the text
export const ROLL_IN = 2; // how many books pass when the wheel starts

export const CAMERA_Z = 11;
export const FIELD_OF_VIEW = 55;
// Books get smaller on screens that are narrower than this (width / height), such
// as tablets, but never smaller than this share.
export const FULL_SIZE_ASPECT = 1.4;
export const SMALLEST_SHARE = 0.55;
// How much of a book's own width stays free between its middle and the edge of
// the screen, and how far out books at the back can be.
export const EDGE_SPACE = 0.6;
export const BACK_WIDTH = 0.75;

const STEP = (Math.PI * 2) / CLASSICS.length; // angle between two books
export const START_ANGLE = -ROLL_IN * STEP;
const GOLDEN_RATIO = 0.618034;

export const WHEEL_BOOKS = createBooks();

// The books in front when the page opens.
export const FIRST_BOOKS = WHEEL_BOOKS.map((_, index) => index).filter(
  (index) => placeOnWheel(index, START_ANGLE).nearness > 0.7,
);

function createBooks() {
  const random = createRandom(SEED);
  return CLASSICS.map(({ cover }, index) => ({
    cover: getHomeCoverUrl(cover),
    // Books take turns on the left (-1) and the right (1) of the text.
    side: index % 2 === 0 ? -1 : 1,
    // From 0 (near the text) to 1 (at the edge of the screen). Steps of the
    // golden ratio keep each book away from the ones just before and after it.
    lane: (index * GOLDEN_RATIO) % 1,
    radius: RADIUS * (1 + (random() * 2 - 1) * UNEVEN),
  }));
}

/** Where a book is when the wheel is turned this far, in radians. */
export function placeOnWheel(index: number, turned: number) {
  const { radius } = WHEEL_BOOKS[index];
  const angle = turned - index * STEP;
  const nearness = (Math.cos(angle) + 1) / 2; // 0 at the back, 1 in front
  const away = 1 - smoothstep(nearness, 0.2, 0.85); // 1 at the back, 0 in front
  return {
    y: Math.sin(angle) * radius,
    z: Math.cos(angle) * radius,
    height: BOOK_HEIGHT * (BACK_SIZE + (1 - BACK_SIZE) * nearness),
    nearness,
    // Books in front pass on both sides of the text (1). On their way to the back
    // they move in behind it (0).
    beside: smoothstep(nearness, 0.3, 0.7),
    blur: away * BACK_BLUR,
    fade: away * BACK_FADE,
  };
}

/** Goes smoothly from 0 to 1 while the value goes from `start` to `end`. */
function smoothstep(value: number, start: number, end: number) {
  const x = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return x * x * (3 - 2 * x);
}
