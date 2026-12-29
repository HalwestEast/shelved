"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { preload } from "react-dom";
import {
  ClassicsCarousel,
  FIRST_ROW_BOOKS,
} from "@/components/classics-carousel";
import { ErrorBoundary } from "@/components/error-boundary";
import { FirstBooks } from "@/components/first-books";
import { HomeHero } from "@/components/home-hero";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { FIRST_BOOKS, WHEEL_BOOKS } from "@/lib/wheel";

// The same widths as Tailwind's `md:` and `max-md:`.
const WIDE = "(width >= 48rem)";
const NARROW = "(width < 48rem)";

// Three.js is large and needs a browser, so load it only when it is shown.
// Phones never load it.
const ClassicsWheel = dynamic(() => import("@/components/classics-wheel"), {
  ssr: false,
});

/** The homepage: a text with a wheel of books around it, or a row on phones. */
export function ClassicsScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const [wheelStarted, setWheelStarted] = useState(false);
  const isWide = useMediaQuery(WIDE);
  const isNarrow = useMediaQuery(NARROW);

  // Load the first covers before anything else, and only the ones this screen
  // needs. The browser reads this at the top of the page.
  for (const index of new Set([...FIRST_ROW_BOOKS, ...FIRST_BOOKS])) {
    preload(WHEEL_BOOKS[index].cover, {
      as: "image",
      fetchPriority: "high",
      media: getMedia(index),
    });
  }

  return (
    <section
      ref={sectionRef}
      aria-label="Welcome"
      className="md:absolute md:inset-x-0 md:top-0 md:h-svh md:min-h-120"
    >
      {/* Without WebGL, only the first books are shown. */}
      {isWide && (
        <ErrorBoundary>
          <ClassicsWheel
            sectionRef={sectionRef}
            started={wheelStarted}
            onStart={() => setWheelStarted(true)}
          />
        </ErrorBoundary>
      )}
      {!wheelStarted && <FirstBooks />}
      <div className="md:hidden">
        <ClassicsCarousel shown={isNarrow} />
      </div>
      <HomeHero />
    </section>
  );
}

/** The screens that show this book first. React allows one hint for each cover. */
function getMedia(index: number) {
  if (!FIRST_BOOKS.includes(index)) return NARROW;
  if (!FIRST_ROW_BOOKS.includes(index)) return WIDE;
  return undefined; // both
}
