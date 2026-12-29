"use client";

import { useEffect, useRef } from "react";
import { useMediaQuery } from "@/lib/hooks/use-media-query";

const BOLD = 700; // the weight of a letter at rest
const THIN = 350; // the weight of the letter right below the mouse
const REACH = 3.6; // how far along the line letters change, in heights of the text
const DELAY = 110; // how slowly the letters follow the mouse, in milliseconds

/**
 * Bold lines of text. The line right below the mouse gets thin there, and its
 * other letters stay bolder the further away they are. The font has to have all
 * those weights.
 */
export function ThinOnHover({ lines }: { lines: string[] }) {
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
          <span key={line} data-line className="block">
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
  const lines = [...text.querySelectorAll<HTMLElement>("[data-line]")].map(
    (element) => {
      const letters = [
        ...element.querySelectorAll<HTMLElement>("[data-letter]"),
      ];
      return { element, letters, weights: letters.map(() => BOLD), width: 0 };
    },
  );
  let mouse: { x: number; y: number } | null = null;
  let frame = 0; // 0 while nothing moves, so it costs nothing then
  let previous = 0;

  /** The weight that every letter of a line should get. */
  function getGoals(line: (typeof lines)[number]) {
    const { element, letters, weights } = line;
    const places = letters.map((letter) => letter.getBoundingClientRect());
    // Thin letters make the line shorter. Keep the width it has at rest, or a
    // mouse at the end of the line would be on it and next to it in turns.
    if (weights.every((weight) => weight === BOLD)) {
      line.width = places[places.length - 1].right - places[0].left;
    }

    const { left, top, bottom, width } = element.getBoundingClientRect();
    const isHovered =
      mouse !== null &&
      mouse.y >= top &&
      mouse.y < bottom &&
      Math.abs(mouse.x - (left + width / 2)) <= line.width / 2;
    if (!isHovered) return letters.map(() => BOLD);

    const reach = REACH * parseFloat(getComputedStyle(element).fontSize);
    return places.map((place) => {
      const distance = Math.abs(mouse!.x - (place.left + place.width / 2));
      // A wave: 1 at the mouse, 0 where it doesn't reach, and soft at both ends.
      const thin = (1 + Math.cos(Math.min(distance / reach, 1) * Math.PI)) / 2;
      return BOLD + (THIN - BOLD) * thin;
    });
  }

  function draw(now: number) {
    const share = 1 - Math.exp(-Math.min(now - previous, 50) / DELAY);
    previous = now;

    // First look where every letter is and only then change them. Otherwise the
    // browser has to work out the places again after each letter.
    const goals = lines.map(getGoals);

    let moving = false;
    lines.forEach(({ letters, weights }, row) => {
      goals[row].forEach((goal, index) => {
        const arrived = Math.abs(goal - weights[index]) < 1;
        weights[index] = arrived
          ? goal
          : weights[index] + (goal - weights[index]) * share;
        letters[index].style.fontWeight = String(Math.round(weights[index]));
        if (!arrived) moving = true;
      });
    });
    frame = moving ? requestAnimationFrame(draw) : 0;
  }

  function start() {
    if (frame) return;
    previous = performance.now();
    frame = requestAnimationFrame(draw);
  }

  // The headline lets the mouse through to the books, so it never gets a hover
  // of its own. Listen everywhere, and look whether the mouse is on a line.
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
    for (const { letters } of lines) {
      for (const letter of letters) letter.style.fontWeight = "";
    }
  };
}
