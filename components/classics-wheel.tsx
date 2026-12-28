"use client";

import { useTexture } from "@react-three/drei";
import { Canvas, invalidate, useFrame } from "@react-three/fiber";
import gsap from "gsap";
import Lenis from "lenis";
import { getImageProps } from "next/image";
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
import { createRandom } from "@/lib/random";

// Numbers to play with.
const RADIUS = 5; // size of the wheel
const BOOK_HEIGHT = 2.5; // size of a book
const BACK_SIZE = 0.72; // size of a book at the back, on top of the perspective
const BACK_BLUR = 0.09; // how blurry books at the back are (0 = sharp)
const BACK_FADE = 0.7; // how faded books at the back are (0 to 1)
const TEXT_SPACE = 0.42; // how much of the width stays free for the text
const UNEVEN = 0.08; // how uneven the wheel's edge is (0 = a perfect circle)
const BOOK_DISTANCE = 100; // pixels to scroll from one book to the next
const DRAG_SPEED = 0.5; // how far it turns when dragged, compared to scrolling
const SMOOTHNESS = 0.08; // smaller = the wheel glides for longer (0 to 1)
const SEED = 7; // another number gives another arrangement

const CAMERA_Z = 11;
const FIELD_OF_VIEW = 55;
const STEP = (Math.PI * 2) / CLASSICS.length; // angle between two books
const GOLDEN_RATIO = 0.618034;

// The wheel lies on its side, like a ferris wheel seen from the front: its axle
// runs from left to right. Scrolling this far turns it around once, and then it
// starts again.
const FULL_TURN = CLASSICS.length * BOOK_DISTANCE;

const BOOKS = createBooks();

function createBooks() {
  const random = createRandom(SEED);
  return CLASSICS.map(({ cover }, index) => ({
    // WebGL can't read images from other sites unless they allow it, so load a
    // copy through Next.js, which serves it from our own address.
    cover: getImageProps({
      src: cover,
      alt: "",
      width: 320,
      height: 480,
      quality: 90,
    }).props.src,
    // Books take turns on the left (-1) and the right (1) of the text.
    side: index % 2 === 0 ? -1 : 1,
    // From 0 (near the text) to 1 (at the edge of the screen). Steps of the
    // golden ratio keep each book away from the ones just before and after it.
    lane: (index * GOLDEN_RATIO) % 1,
    radius: RADIUS * (1 + (random() * 2 - 1) * UNEVEN),
  }));
}

export default function ClassicsWheel({
  sectionRef,
}: {
  /** Scrolling anywhere in here turns the wheel, so also over the text. */
  sectionRef: RefObject<HTMLElement | null>;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis>(null);
  const angleRef = useRef(0); // how far the wheel is turned, in radians
  const isOverRef = useRef(false); // is the mouse over the wheel?
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  // Read again when dark mode changes, so books at the back always fade into
  // the page's own background colour.
  useMediaQuery("(prefers-color-scheme: dark)");
  const background = getBackground();

  const handleScroll = useEffectEvent(({ scroll, limit }: Lenis) => {
    angleRef.current = (scroll / limit) * Math.PI * 2;
    invalidate(); // draw one new frame
  });

  const rollIn = useEffectEvent((lenis: Lenis) => {
    const position = (angleRef.current / (Math.PI * 2)) * FULL_TURN;
    lenis.scrollTo(position - 2 * BOOK_DISTANCE, { immediate: true });
    lenis.scrollTo(position);
  });

  useEffect(() => {
    const [section, scroller] = [sectionRef.current, scrollerRef.current];
    if (!section || !scroller) return;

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
  }, [sectionRef]);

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
          {/* Books fade out quickly below the header and at the bottom.
              touch-none lets a finger turn the wheel instead of the page. */}
          <div
            onPointerDown={handlePointerDown}
            onPointerEnter={() => {
              isOverRef.current = true;
            }}
            onPointerLeave={() => {
              isOverRef.current = false;
            }}
            className="sticky top-0 h-svh min-h-120 cursor-grab touch-none mask-[linear-gradient(transparent_4.5rem,black_6.5rem,black_calc(100%-2rem),transparent)] select-none active:cursor-grabbing"
          >
            <Canvas
              flat // Keep the covers' own colours.
              frameloop="demand" // Draw only while something moves.
              dpr={[1, 2]}
              camera={{ position: [0, 0, CAMERA_Z], fov: FIELD_OF_VIEW }}
            >
              <FindBookUnderMouse isOverRef={isOverRef} />
              {BOOKS.map((book, index) => (
                // Each book appears as soon as its own cover has loaded.
                <ErrorBoundary key={book.cover}>
                  <Suspense fallback={null}>
                    <Book
                      index={index}
                      angleRef={angleRef}
                      background={background}
                      still={still}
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
}: {
  index: number;
  angleRef: RefObject<number>;
  background: Color;
  still: boolean;
}) {
  const { cover, side, lane, radius } = BOOKS[index];
  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);
  // Both go from 0 to 1. GSAP changes them, and useFrame draws them.
  const motionRef = useRef({ growth: 0, hover: 0 });
  const [hovered, setHovered] = useState(false);
  const mouseRef = useRef({ x: 0.5, y: 0.5 }); // where it is on the cover
  const texture = useTexture(cover);
  const image = texture.image as HTMLImageElement;
  const ratio = image.width / image.height;
  const [uniforms] = useState(() => createBookUniforms(texture, ratio));

  // Grow from nothing when the cover has loaded.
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
    const angle = angleRef.current - index * STEP;
    const nearness = (Math.cos(angle) + 1) / 2; // 0 at the back, 1 in front
    const y = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;

    // Smaller books on narrow screens, such as tablets.
    const height =
      BOOK_HEIGHT *
      MathUtils.clamp(aspect / 1.4, 0.55, 1) *
      MathUtils.lerp(BACK_SIZE, 1, nearness);
    const width = height * ratio;

    // Books in front pass on both sides of the text. On their way to the back
    // they move in behind it.
    const halfView = halfViewWidth(CAMERA_Z - z, aspect);
    const inner = halfView * TEXT_SPACE + width / 2;
    const outer = Math.max(inner, halfView - width * 0.6);
    const front = MathUtils.lerp(inner, outer, lane);
    const back = halfView * 0.75 * lane;
    const x = MathUtils.lerp(
      back,
      front,
      MathUtils.smoothstep(nearness, 0.3, 0.7),
    );
    mesh.position.set(x * side, y, z);
    mesh.scale.set(width * growth, height * growth, 1);

    // Out of focus at the back. A book under the mouse comes into focus.
    const away =
      (1 - MathUtils.smoothstep(nearness, 0.2, 0.85)) * (1 - hover * 0.85);
    shader.blur.value = away * BACK_BLUR;
    shader.fade.value = away * BACK_FADE;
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
