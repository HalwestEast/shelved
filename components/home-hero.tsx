import localFont from "next/font/local";
import Link from "next/link";
import { ThinNearMouse } from "@/components/thin-near-mouse";

// Sentient with every weight from 200 to 700, from fontshare.com. It has the same
// licence as the logo's font in site-header.tsx.
const sentient = localFont({
  src: "../app/fonts/sentient-variable.woff2",
  weight: "200 700",
  adjustFontFallback: "Times New Roman",
});

const HEADLINE = [
  "Discover great books,",
  "create and share",
  "your own lists",
];

/**
 * The text on the homepage. On wide screens it lies on top of the books,
 * so the mouse goes through to them, except on the link. On phones it comes
 * below them.
 */
export function HomeHero() {
  return (
    <div className="page-width flex flex-col items-center pb-10 text-center md:pointer-events-none md:absolute md:inset-0 md:justify-center md:pt-18 md:pb-0">
      {/* The text grows with the screen (vw), so it always fits between the
          books. */}
      <h1
        className={`text-[clamp(1.5rem,8.2vw,2.25rem)] leading-[1.08] tracking-tight md:text-[clamp(1.875rem,3.9vw,4rem)] ${sentient.className}`}
      >
        <ThinNearMouse lines={HEADLINE} />
      </h1>
      <Link
        href="/lists"
        className="mt-6 px-4 py-2 font-normal underline decoration-1 underline-offset-6 transition-colors hover:text-muted md:pointer-events-auto"
      >
        Explore
      </Link>
    </div>
  );
}
