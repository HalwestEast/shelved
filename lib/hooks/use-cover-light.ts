import { useCallback, useEffect, useRef, type PointerEvent } from "react";
import { createCoverLight, type CoverLight } from "@/lib/cover-light";

/** Lights up a cover where the mouse is. Fingers and pens don't have a light. */
export function useCoverLight() {
  const lightRef = useRef<CoverLight>(null);
  useEffect(() => () => lightRef.current?.destroy(), []);

  /**
   * Call this when the pointer moves. The element that listens has to lie
   * exactly over `cover`, or be the cover itself.
   */
  const moveLight = useCallback(
    (cover: HTMLElement, event: PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "mouse") return;
      const box = event.currentTarget.getBoundingClientRect();
      const place = {
        x: (event.clientX - box.left) / box.width,
        y: (box.bottom - event.clientY) / box.height,
      };
      lightRef.current ??= createCoverLight(cover, place, () => {
        lightRef.current = null;
      });
      lightRef.current?.move(place);
    },
    [],
  );

  const hideLight = useCallback(() => lightRef.current?.hide(), []);

  return { moveLight, hideLight };
}
