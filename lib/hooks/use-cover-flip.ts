import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { useRef } from "react";
import { flushSync } from "react-dom";
import {
  copyFlight,
  flyIn,
  flyOut,
  prepareFlight,
  startFromCovers,
  whenLoaded,
  type Flight,
} from "@/lib/shelf-flight";

gsap.registerPlugin(Flip);
// Drawing a long list for the first time can take a moment. Animations wait for
// that instead of skipping ahead.
gsap.ticker.lagSmoothing(100, 16);

// How long each cover travels, in seconds.
const TRAVEL_TIME = 0.7;
// How long each cover waits after the one before it. Covers after the first
// few are usually off the screen, so they all leave together.
const WAIT = 0.025;
const WAITING_COVERS = 12;
const EASE = "power2.inOut";
const FADE_TIME = 0.4;

/**
 * Lets books travel to their new places when a list changes its layout.
 *
 * Put `stageRef` on an element with only the list in it, then make the change
 * inside `flip`. Every Poster travels, and everything marked with `data-fade-in`
 * fades in. Between two layouts with covers, the covers have to stay the same
 * elements, so change their classes instead of showing different ones. To and
 * from a ListShelf, its 3D books travel instead.
 */
export function useCoverFlip() {
  const stageRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline>(null);
  // The shelf whose books are in the air, if there is one.
  const flightRef = useRef<Flight>(null);

  function flip(change: () => void) {
    const stage = stageRef.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!stage || still || !stage.querySelector("[data-cover], [data-book]")) {
      change();
      return;
    }

    // 1. Remember where everything is now, even in the middle of a flight.
    const height = stage.offsetHeight;
    const covers = findCovers(stage);
    const coverBoxes = covers.map((cover) => cover.getBoundingClientRect());
    const coverState = Flip.getState(covers);
    const flight = flightRef.current ?? findShelf(stage);
    const copy = flight && copyFlight(flight);

    // Finish the last animation, and take away its copy of the shelf.
    timelineRef.current?.progress(1);
    stage.querySelector("[data-shelf][inert]")?.remove();

    // 2. Change the page. flushSync makes React do it now instead of later. The
    // fixed height stops the page from scrolling when the new layout is shorter.
    stage.style.height = `${height}px`;
    flushSync(change);

    // 3. Start from the old places and travel to the new ones.
    const timeline = gsap.timeline();
    timelineRef.current = timeline;
    const shelf = findShelf(stage);
    if (shelf) {
      if (copy) {
        shelf.books.forEach((book, index) => {
          book.pose = { ...copy.books[index].pose };
        });
      } else {
        startFromCovers(shelf, coverBoxes);
      }
      flightRef.current = shelf;
      flyIn(timeline, shelf);
      // The shelf has its own animations for a book you choose, so stop ours.
      for (const type of ["click", "keydown"]) {
        const finish = () => timeline.progress(1);
        shelf.shelf.addEventListener(type, finish, {
          capture: true,
          once: true,
        });
      }
      timeline.call(() => {
        flightRef.current = null;
      });
    } else if (copy) {
      stage.append(copy.shelf);
      flightRef.current = copy;
      const newCovers = findCovers(stage);
      flyOut(timeline, copy, newCovers);
      timeline.call(() => {
        flightRef.current = null;
        whenLoaded(...newCovers).then(() =>
          gsap.delayedCall(0.2, () => copy.shelf.remove()),
        );
      });
    } else {
      timeline.add(
        Flip.from(coverState, {
          scale: true,
          duration: TRAVEL_TIME,
          ease: EASE,
          stagger: (index: number) => Math.min(index, WAITING_COVERS) * WAIT,
        }),
        0,
      );
    }
    // The text appears once the books are out of the way.
    const isFlight = flightRef.current !== null;
    showRest(
      timeline,
      stage,
      isFlight
        ? Math.max(0, timeline.duration() - FADE_TIME)
        : TRAVEL_TIME * 0.6,
    );
  }

  return { stageRef, flip };
}

function findShelf(stage: HTMLElement) {
  const shelf = stage.querySelector<HTMLElement>("[data-shelf]:not([inert])");
  return shelf && prepareFlight(shelf);
}

function findCovers(stage: HTMLElement) {
  return Array.from(stage.querySelectorAll<HTMLElement>("[data-cover]"));
}

/** Lets everything around the books appear, and what is below them move along. */
function showRest(
  timeline: gsap.core.Timeline,
  stage: HTMLElement,
  fadeStart: number,
) {
  const layout = stage.firstElementChild as HTMLElement;
  const slow = { duration: TRAVEL_TIME, ease: EASE };
  timeline.to(
    stage,
    { height: layout.offsetHeight, clearProps: "height", ...slow },
    0,
  );
  timeline.from(
    layout.querySelectorAll("[data-line]"),
    { borderColor: "transparent", clearProps: "borderColor", ...slow },
    0,
  );
  const fading = layout.querySelectorAll("[data-fade-in]");
  if (fading.length > 0) {
    timeline.from(
      fading,
      {
        opacity: 0,
        duration: FADE_TIME,
        ease: "none",
        clearProps: "opacity",
      },
      fadeStart,
    );
  }
}
