"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { createCoverShader, type CoverShader } from "@/lib/cover-shader";

// Adds the hover shader on top of a cover. Mouse only, and skipped for people
// who prefer reduced motion.
export function ShadedCover({
  src,
  children,
}: {
  src?: string;
  children: ReactNode;
}) {
  const shaderRef = useRef<CoverShader | null>(null);
  useEffect(() => () => shaderRef.current?.destroy(), []);

  function handleEnter(event: PointerEvent<HTMLSpanElement>) {
    if (!src || event.pointerType !== "mouse") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // WebGL can't read images from other sites unless they allow it (CORS), so
    // load a copy through Next.js, which serves it from our own address.
    const { props } = getImageProps({ src, alt: "", width: 160, height: 240 });

    shaderRef.current ??= createCoverShader(
      event.currentTarget,
      props.src,
      "pointer-events-none absolute inset-0 size-full object-contain object-left-bottom",
      () => {
        shaderRef.current = null;
      },
    );
    shaderRef.current.setActive(true);
  }

  return (
    <span
      className="relative mb-2 block h-60 w-40"
      onPointerEnter={handleEnter}
      onPointerMove={(event) =>
        shaderRef.current?.move(event.clientX, event.clientY)
      }
      onPointerLeave={() => shaderRef.current?.setActive(false)}
    >
      {children}
    </span>
  );
}
