"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { ClassicsCarousel } from "@/components/classics-carousel";
import { ErrorBoundary } from "@/components/error-boundary";
import { HomeHero } from "@/components/home-hero";
import { useMediaQuery } from "@/lib/hooks/use-media-query";

// Three.js is large and needs a browser, so load it only when it is shown.
// Phones never load it.
const ClassicsWheel = dynamic(() => import("@/components/classics-wheel"), {
  ssr: false,
});

/** The homepage: a text with a wheel of books around it, or a row on phones. */
export function ClassicsScene() {
  const sectionRef = useRef<HTMLElement>(null);
  // The same widths as Tailwind's `md:` and `max-md:`.
  const isWide = useMediaQuery("(width >= 48rem)");
  const isNarrow = useMediaQuery("(width < 48rem)");

  return (
    <section
      ref={sectionRef}
      aria-label="Welcome"
      className="md:absolute md:inset-x-0 md:top-0 md:h-svh md:min-h-120"
    >
      {/* Without WebGL, only the text is shown. */}
      {isWide && (
        <ErrorBoundary>
          <ClassicsWheel sectionRef={sectionRef} />
        </ErrorBoundary>
      )}
      <div className="md:hidden">
        <ClassicsCarousel shown={isNarrow} />
      </div>
      <HomeHero />
    </section>
  );
}
