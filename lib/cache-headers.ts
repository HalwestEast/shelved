// How long browsers and the CDN of the host may keep an answer. (A CDN keeps
// copies on servers all over the world, so most visits never reach ours.)
//
// max-age:                in the browser
// s-maxage:               in the CDN
// stale-while-revalidate: how much longer the CDN may send its old copy, while
//                         it gets a new one in the background
//
// Only for answers that are the same for everyone. Never use these for anything
// about the person who asks.

const HOUR = 60 * 60;
const DAY = 24 * HOUR;

function keep(browser: number, cdn: number, old: number) {
  return `public, max-age=${browser}, s-maxage=${cdn}, stale-while-revalidate=${old}`;
}

export const CACHE = {
  /** The address has a version in it, so what is behind it never changes. */
  forever: `public, max-age=${365 * DAY}, s-maxage=${365 * DAY}, immutable`,
  /** Facts about a book hardly ever change. */
  book: keep(DAY, 30 * DAY, 365 * DAY),
  /** New books can appear in a search. */
  search: keep(HOUR, DAY, 30 * DAY),
  /** The picture of a profile changes with its lists. */
  profile: keep(HOUR, DAY, 7 * DAY),
  /** Something was missing, so try again soon. */
  incomplete: keep(0, 5 * 60, 0),
};
