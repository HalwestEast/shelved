import "server-only";

// Where this site is. Chat apps and search engines need the whole address of a
// page or a picture. Reading it from each visit would work everywhere, but then
// no page could be kept ready in the cache.
//
// Vercel fills in the first one by itself. The second is for when it doesn't.
const host =
  process.env.VERCEL_PROJECT_PRODUCTION_URL ??
  (process.env.NODE_ENV === "production" ? "shelv-ed.vercel.app" : null);

export const SITE_ORIGIN = new URL(
  host ? `https://${host}` : "http://localhost:3000",
);
