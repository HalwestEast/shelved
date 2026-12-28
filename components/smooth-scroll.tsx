"use client";

import { ReactLenis, useLenis } from "lenis/react";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

/**
 * Smooth scrolling for every page. Lenis turns it off by itself for people who
 * prefer reduced motion. The books on the homepage have their own Lenis.
 */
export function SmoothScroll() {
  return (
    <>
      <ReactLenis
        root
        options={{
          autoRaf: true,
          // Pop-ups, menus and text areas keep their own scrolling.
          allowNestedScroll: true,
          stopInertiaOnNavigate: true,
          // Measure the page at each scroll. Otherwise the first scroll is lost
          // when it comes right after new content.
          naiveDimensions: true,
        }}
      />
      <Suspense fallback={null}>
        <StopOnNavigation />
      </Suspense>
    </>
  );
}

// Without this, a scroll that is still gliding would continue on the next page.
// Lenis notices clicks on links by itself, but not searches or the back button.
function StopOnNavigation() {
  const lenis = useLenis();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    lenis?.reset();
  }, [lenis, pathname, searchParams]);

  return null;
}
