"use client";

import Image from "next/image";
import { getCoverUrl } from "@/lib/cover-url";
import { useCoverLight } from "@/lib/hooks/use-cover-light";

// A cover cropped to the same 2:3 shape as every other, with a thin edge. Give
// `alt` when the title isn't written next to it. For a cover that is always
// small, `sizes` is its width on screen, so Next.js can send a small copy.
// Without it, the cover is the copy that every view of a list shares.
// The mouse lights it up. useCoverFlip finds covers by their `data-cover`.
export function Poster({
  src,
  alt = "",
  sizes,
  className = "",
}: {
  src?: string;
  alt?: string;
  sizes?: string;
  className?: string;
}) {
  const { moveLight, hideLight } = useCoverLight();

  return (
    <span
      data-cover
      onPointerMove={(event) => moveLight(event.currentTarget, event)}
      onPointerLeave={hideLight}
      className={`relative block aspect-2/3 overflow-hidden rounded-xs bg-background ${className}`}
    >
      {src ? (
        <>
          {/* Light grey until the picture is there. */}
          <span className="absolute inset-0 bg-foreground/5" />
          <Image
            src={sizes ? src : getCoverUrl(src)}
            unoptimized={!sizes} // The shared copy already is.
            alt={alt}
            fill
            sizes={sizes}
            loading="eager"
            className="object-cover"
          />
        </>
      ) : (
        <span
          dir="auto"
          className="block size-full bg-foreground/5 p-2 text-sm wrap-break-word text-muted"
        >
          {alt}
        </span>
      )}
      <span className="pointer-events-none absolute inset-0 rounded-xs border border-foreground/15" />
    </span>
  );
}
