import localFont from "next/font/local";
import Link from "next/link";

// Sentient Regular, from fontshare.com, with the same licence as the logo's font
// in site-header.tsx.
const sentient = localFont({
  src: "../app/fonts/sentient-regular.woff2",
  weight: "400",
  adjustFontFallback: "Times New Roman",
});

/**
 * The text on the homepage. On wide screens it lies on top of the books,
 * so the mouse goes through to them, except on the links. On phones it comes
 * below them.
 */
export function HomeHero() {
  return (
    <div className="page-width flex flex-col items-center pb-10 text-center md:pointer-events-none md:absolute md:inset-0 md:justify-center md:pt-18 md:pb-0">
      <h1
        className={`text-5xl leading-none font-normal tracking-tighter text-balance md:w-90 lg:w-120 lg:text-7xl ${sentient.className}`}
      >
        Every story needs a shelf
      </h1>
      <p className="mt-5 max-w-80 text-muted">
        Collect the books you love, and put them in lists of your own.
      </p>
      <div className="mt-7 flex items-center gap-6 text-sm md:*:pointer-events-auto">
        <Link
          href="/lists/new"
          className="flex h-10 items-center rounded-xs bg-foreground px-5 font-normal text-background"
        >
          Make a list
        </Link>
        <Link
          href="/lists"
          className="flex h-10 items-center text-muted transition-colors hover:text-foreground"
        >
          See your lists
        </Link>
      </div>
    </div>
  );
}
