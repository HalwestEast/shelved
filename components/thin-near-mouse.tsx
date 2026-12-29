"use client";

import { useEffect, useRef } from "react";
import { useMediaQuery } from "@/lib/hooks/use-media-query";

const BOLD = 700; // the weight of a letter far away from the mouse
const THIN = 350; // the weight of a letter right below the mouse
const REACH = 3.6; // how far the mouse reaches, in heights of the text
const OTHER_LINES = 1.9; // higher: the lines above and below change less
const DELAY = 110; // how slowly the letters follow the mouse, in milliseconds

/**
 * Bold lines of text that get thin where the mouse is. The further a letter is
 * from the mouse, the bolder it stays. The font has to have all those weights.
 */
export function ThinNearMouse({ lines }: { lines: string[] }) {
  const textRef = useRef<HTMLSpanElement>(null);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    if (!textRef.current || still) return;
    return followMouse(textRef.current);
  }, [still]);

  return (
    <>
      {/* Screen readers could spell out the separate letters below. */}
      <span className="sr-only">{lines.join(" ")}</span>
      <span ref={textRef} aria-hidden="true" className="font-bold">
        {lines.map((line) => (
          <span key={line} className="block">
            {[...line].map((letter, index) => (
              <span key={index} data-letter>
                {letter}
              </span>
            ))}
          </span>
        ))}
      </span>
    </>
  );
}

/** Returns a function that stops it. */
function followMouse(text: HTMLElement) {
  const letters = [...text.querySelectorAll<HTMLElement>("[data-letter]")];
  const weights = letters.map(() => BOLD);
  let mouse: { x: number; y: number } | null = null;
  let frame = 0; // 0 while nothing moves, so it costs nothing then
  let previous = 0;

  function draw(now: number) {
    const share = 1 - Math.exp(-Math.min(now - previous, 50) / DELAY);
    previous = now;

    // First look where every letter is and only then change them. Otherwise the
    // browser has to work out the places again after each letter.
    const reach = REACH * parseFloat(getComputedStyle(text).fontSize);
    const goals = letters.map((letter) => {
      if (!mouse) return BOLD;
      const { left, top, width, height } = letter.getBoundingClientRect();
      const distance = Math.hypot(
        mouse.x - (left + width / 2),
        (mouse.y - (top + height / 2)) * OTHER_LINES,
      );
      // A wave: 1 at the mouse, 0 where it doesn't reach, and soft at both ends.
      const near = Math.min(distance / reach, 1);
      const thin = (1 + Math.cos(near * Math.PI)) / 2;
      return BOLD + (THIN - BOLD) * thin;
    });

    let moving = false;
    goals.forEach((goal, index) => {
      const step = (goal - weights[index]) * share;
      const arrived = Math.abs(goal - weights[index]) < 1;
      weights[index] = arrived ? goal : weights[index] + step;
      letters[index].style.fontWeight = String(Math.round(weights[index]));
      if (!arrived) moving = true;
    });
    frame = moving ? requestAnimationFrame(draw) : 0;
  }

  function start() {
    if (frame) return;
    previous = performance.now();
    frame = requestAnimationFrame(draw);
  }

  // The headline lets the mouse through to the books, so listen everywhere.
  const controller = new AbortController();
  const { signal } = controller;
  window.addEventListener(
    "pointermove",
    ({ pointerType, clientX, clientY }) => {
      if (pointerType === "touch") return; // a finger can't hover
      mouse = { x: clientX, y: clientY };
      start();
    },
    { signal },
  );
  document.documentElement.addEventListener(
    "pointerleave",
    () => {
      mouse = null;
      start();
    },
    { signal },
  );

  return () => {
    controller.abort();
    cancelAnimationFrame(frame);
    for (const letter of letters) letter.style.fontWeight = "";
  };
}
