"use client";

import { useTexture } from "@react-three/drei";
import { Canvas, invalidate, useFrame } from "@react-three/fiber";
import gsap from "gsap";
import Lenis from "lenis";
import {
  Suspense,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";
import {
  Color,
  MathUtils,
  NoColorSpace,
  type Mesh,
  type ShaderMaterial,
} from "three";
import { ErrorBoundary } from "@/components/error-boundary";
import {
  BOOK_FRAGMENT,
  BOOK_VERTEX,
  createBookUniforms,
} from "@/lib/book-shader";
import { CLASSICS } from "@/lib/classics";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import {
  BACK_WIDTH,
  CAMERA_Z,
  EDGE_SPACE,
  FIELD_OF_VIEW,
  FIRST_BOOKS,
  FULL_SIZE_ASPECT,
  placeOnWheel,
  ROLL_IN,
  SMALLEST_SHARE,
  START_ANGLE,
  TEXT_SPACE,
  WHEEL_BOOKS,
} from "@/lib/wheel";

// Numbers to play with. There are more in lib/wheel.ts.
const BOOK_DISTANCE = 100; // pixels to scroll from one book to the next
const DRAG_SPEED = 0.5; // how far it turns when dragged, compared to scrolling
const SMOOTHNESS = 0.08; // smaller = the wheel glides for longer (0 to 1)
const LONGEST_WAIT = 3000; // start after this time, even if a cover is missing

// The wheel lies on its side, like a ferris wheel seen from the front: its axle
// runs from left to right. Scrolling this far turns it around once, and then it
// starts again.
const FULL_TURN = CLASSICS.length * BOOK_DISTANCE;

export default function ClassicsWheel({
  sectionRef,
  started,
  onStart,
}: {
  /** Scrolling anywhere in here turns the wheel, so also over the text. */
  sectionRef: RefObject<HTMLElement | null>;
  /** Until it starts, it stands still behind the pictures of FirstBooks. */
  started: boolean;
  /** Called when all of those books are drawn here too. */
  onStart: () => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis>(null);
  const angleRef = useRef(START_ANGLE); // how far it is turned, in radians
  const waitingRef = useRef(new Set(FIRST_BOOKS)); // books not drawn yet
  const isOverRef = useRef(false); // is the mouse over the wheel?
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const background = getBackground();

  const handleScroll = useEffectEvent(({ scroll, limit }: Lenis) => {
    angleRef.current = (scroll / limit) * Math.PI * 2;
    invalidate(); // draw one new frame
  });

  // Rolls in when it starts, and again when you come back to this page.
  const rollIn = useEffectEvent((lenis: Lenis) => {
    const position = (angleRef.current / (Math.PI * 2)) * FULL_TURN;
    lenis.scrollTo(position, { immediate: true });
    lenis.scrollTo(position + ROLL_IN * BOOK_DISTANCE);
  });

  const start = useEffectEvent(onStart);
  useEffect(() => {
    if (started) return;
    const timer = setTimeout(start, LONGEST_WAIT);
    return () => clearTimeout(timer);
  }, [started]);

  useEffect(() => {
    const [section, scroller] = [sectionRef.current, scrollerRef.current];
    if (!started || !section || !scroller) return;

    const lenis = new Lenis({
      wrapper: scroller,
      content: scroller.firstElementChild as HTMLElement,
      eventsTarget: section,
      infinite: true,
      lerp: SMOOTHNESS,
      syncTouch: true, // needed to scroll without an end on touch screens
      touchMultiplier: DRAG_SPEED,
    });
    lenisRef.current = lenis;
    lenis.on("scroll", handleScroll);
    rollIn(lenis);

    // GSAP's clock moves everything, so nothing is a frame behind.
    const tick = (seconds: number) => lenis.raf(seconds * 1000);
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [sectionRef, started]);

  function handleBookLoaded(index: number) {
    const waiting = waitingRef.current;
    if (!waiting.delete(index) || waiting.size > 0) return;
    // The next frame draws it, and the one after that comes when it is done.
    requestAnimationFrame(() => requestAnimationFrame(onStart));
  }

  // Lenis handles scrolling and fingers. This adds dragging with a mouse.
  function handlePointerDown(event: PointerEvent) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    let previous = event.clientY;
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener(
      "pointermove",
      ({ clientY }) => {
        const lenis = lenisRef.current;
        const distance = (previous - clientY) * DRAG_SPEED;
        previous = clientY;
        // Not programmatic: treat it like scrolling, which adds up.
        lenis?.scrollTo(lenis.targetScroll + distance, {
          programmatic: false,
          lerp: SMOOTHNESS * 2,
        });
      },
      { signal },
    );
    const stop = () => controller.abort();
    window.addEventListener("pointerup", stop, { signal });
    window.addEventListener("pointercancel", stop, { signal });
  }

  return (
    <>
      {/* An empty page inside the page, as long as one full turn. Scrolling
          through it turns the wheel, which sticks to the screen. */}
      <div
        ref={scrollerRef}
        aria-hidden="true"
        className="size-full overflow-hidden"
      >
        <div style={{ height: `calc(100% + ${FULL_TURN}px)` }}>
          {/* touch-none lets a finger turn the wheel instead of the page. */}
          <div
            onPointerDown={handlePointerDown}
            onPointerEnter={() => {
              isOverRef.current = true;
            }}
            onPointerLeave={() => {
              isOverRef.current = false;
            }}
            className="wheel-fade sticky top-0 h-svh min-h-120 cursor-grab touch-none select-none active:cursor-grabbing"
          >
            <Canvas
              flat // Keep the covers' own colours.
              frameloop="demand" // Draw only while something moves.
              dpr={[1, 2]}
              camera={{ position: [0, 0, CAMERA_Z], fov: FIELD_OF_VIEW }}
            >
              <FindBookUnderMouse isOverRef={isOverRef} />
              {WHEEL_BOOKS.map((book, index) => (
                // Each book appears as soon as its own cover has loaded.
                <ErrorBoundary key={book.cover}>
                  <Suspense fallback={null}>
                    <Book
                      index={index}
                      angleRef={angleRef}
                      background={background}
                      still={still}
                      // Books that already show as a picture don't grow.
                      startsFull={!started && FIRST_BOOKS.includes(index)}
                      onLoaded={handleBookLoaded}
                    />
                  </Suspense>
                </ErrorBoundary>
              ))}
            </Canvas>
          </div>
        </div>
      </div>

      {/* The books are only a picture, so screen readers get their titles. */}
      <ul aria-label="Classics" className="sr-only">
        {CLASSICS.map(({ id, title }) => (
          <li key={id}>{title}</li>
        ))}
      </ul>
    </>
  );
}

// Books also move while the mouse stays still. This looks again which book is
// under it, each time the wheel is drawn.
function FindBookUnderMouse({ isOverRef }: { isOverRef: RefObject<boolean> }) {
  useFrame(({ events }) => {
    if (isOverRef.current) events.update?.();
  });
  return null;
}

function Book({
  index,
  angleRef,
  background,
  still,
  startsFull,
  onLoaded,
}: {
  index: number;
  angleRef: RefObject<number>;
  background: Color;
  still: boolean;
  startsFull: boolean;
  onLoaded: (index: number) => void;
}) {
  const { cover, side, lane } = WHEEL_BOOKS[index];
  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);
  // Both go from 0 to 1. GSAP changes them, and useFrame draws them.
  const motionRef = useRef({ growth: startsFull ? 1 : 0, hover: 0 });
  const [hovered, setHovered] = useState(false);
  const mouseRef = useRef({ x: 0.5, y: 0.5 }); // where it is on the cover
  const texture = useTexture(cover);
  const image = texture.image as HTMLImageElement;
  const ratio = image.width / image.height;
  const [uniforms] = useState(() => createBookUniforms(texture, ratio));

  // This part only runs once the cover has loaded.
  const reportLoaded = useEffectEvent(() => onLoaded(index));
  useEffect(() => reportLoaded(), []);

  // Grow from nothing.
  useEffect(() => {
    const tween = gsap.to(motionRef.current, {
      growth: 1,
      duration: still ? 0 : 0.9,
      ease: "power3.out",
      onUpdate: () => invalidate(),
    });
    return () => {
      tween.kill();
    };
  }, [still]);

  useEffect(() => {
    const tween = gsap.to(motionRef.current, {
      hover: hovered ? 1 : 0,
      duration: 0.45,
      ease: "power2.out",
      onUpdate: () => invalidate(),
    });
    return () => {
      tween.kill();
    };
  }, [hovered]);

  useFrame(({ size }, delta) => {
    const mesh = meshRef.current;
    const shader = materialRef.current?.uniforms;
    if (!mesh || !shader) return;
    const { growth, hover } = motionRef.current;
    const aspect = size.width / size.height;

    // Only the position goes around. The book itself never turns, so it stays
    // flat and upright, like a cabin on a ferris wheel.
    const place = placeOnWheel(index, angleRef.current);
    const { y, z, beside } = place;
    const height =
      place.height *
      MathUtils.clamp(aspect / FULL_SIZE_ASPECT, SMALLEST_SHARE, 1);
    const width = height * ratio;

    // If you change this, also change it in first-books.tsx.
    const halfView = halfViewWidth(CAMERA_Z - z, aspect);
    const inner = halfView * TEXT_SPACE + width / 2;
    const outer = Math.max(inner, halfView - width * EDGE_SPACE);
    const front = MathUtils.lerp(inner, outer, lane);
    const back = halfView * BACK_WIDTH * lane;
    const x = MathUtils.lerp(back, front, beside);
    mesh.position.set(x * side, y, z);
    mesh.scale.set(width * growth, height * growth, 1);

    // Out of focus at the back. A book under the mouse comes into focus.
    const outOfFocus = 1 - hover * 0.85;
    shader.blur.value = place.blur * outOfFocus;
    shader.fade.value = place.fade * outOfFocus;
    shader.hover.value = hover;
    shader.background.value.copy(background);
    // The light follows the mouse with a small delay.
    const light = shader.pointer.value;
    const { x: mouseX, y: mouseY } = mouseRef.current;
    if (Math.hypot(mouseX - light.x, mouseY - light.y) > 0.001) {
      const share = still ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) * 9);
      light.x += (mouseX - light.x) * share;
      light.y += (mouseY - light.y) * share;
      invalidate();
    }
  });

  return (
    <mesh
      ref={meshRef}
      scale={0}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse" || !event.uv) return;
        event.stopPropagation(); // Ignore books behind this one.
        const { x, y } = event.uv;
        mouseRef.current = { x, y };
        setHovered(true);
        invalidate(); // so the light can follow the mouse
      }}
      onPointerOut={() => setHovered(false)}
    >
      <planeGeometry />
      <shaderMaterial
        ref={materialRef}
        args={[
          {
            uniforms,
            vertexShader: BOOK_VERTEX,
            fragmentShader: BOOK_FRAGMENT,
            transparent: true, // for the soft edges
            depthWrite: false,
          },
        ]}
      />
    </mesh>
  );
}

function getBackground() {
  const style = getComputedStyle(document.documentElement);
  // The shader uses colours as they are, so three.js must not convert this one.
  return new Color().setStyle(
    style.getPropertyValue("--background").trim(),
    NoColorSpace,
  );
}

// Half of the width that the camera can see at this distance.
function halfViewWidth(distance: number, aspect: number) {
  return Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2)) * distance * aspect;
}
