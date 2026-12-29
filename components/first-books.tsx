import Image from "next/image";
import {
  BACK_WIDTH,
  CAMERA_Z,
  EDGE_SPACE,
  FIELD_OF_VIEW,
  FIRST_BOOKS,
  FULL_SIZE_ASPECT,
  placeOnWheel,
  SMALLEST_SHARE,
  START_ANGLE,
  TEXT_SPACE,
  WHEEL_BOOKS,
} from "@/lib/wheel";

/**
 * The front books of the wheel as plain pictures. They are part of the page
 * itself, so they show together with the text. The 3D wheel takes a while to
 * load, starts with its books in exactly the same places, and then replaces them.
 */
export function FirstBooks() {
  return (
    <div
      aria-hidden="true"
      className="wheel-fade pointer-events-none absolute inset-x-0 top-0 h-svh min-h-120 overflow-hidden [container-type:size] max-md:hidden"
    >
      {FIRST_BOOKS.map((index) => (
        <Image
          key={index}
          src={WHEEL_BOOKS[index].cover}
          unoptimized // It already is.
          alt=""
          width={200}
          height={300}
          loading="eager"
          className="absolute left-1/2 w-auto max-w-none"
          style={getStyle(index)}
        />
      ))}
    </div>
  );
}

/**
 * The same calculation as in classics-wheel.tsx, but written in CSS, because the
 * server doesn't know the size of the screen. 100cqw and 100cqh are the width and
 * height of the wheel, and in `translate` 100% is the width of the book itself.
 */
function getStyle(index: number) {
  const { side, lane } = WHEEL_BOOKS[index];
  const { y, z, height, nearness, beside, blur, fade } = placeOnWheel(
    index,
    START_ANGLE,
  );
  // How much of the screen's height one unit in the 3D world takes up here.
  const halfView = Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180));
  const unit = 1 / (2 * halfView * (CAMERA_Z - z));

  const screen = `clamp(${round(SMALLEST_SHARE * 100)}cqh, ${round(100 / FULL_SIZE_ASPECT)}cqw, 100cqh)`;
  const inner = `${round(TEXT_SPACE * 50)}cqw + 50%`;
  const room = `max(0px, ${round((1 - TEXT_SPACE) * 50)}cqw - ${round((EDGE_SPACE + 0.5) * 100)}%)`;
  const front = `${inner} + ${round(lane)} * ${room}`;
  const back = `${round(BACK_WIDTH * lane * 50)}cqw`;
  const x = `${round(1 - beside)} * ${back} + ${round(beside)} * (${front})`;

  return {
    top: `${round(50 - y * unit * 100)}%`,
    height: `calc(${round(height * unit)} * ${screen})`,
    translate: `calc(-50% + ${side} * (${x})) -50%`,
    zIndex: Math.round(nearness * 100),
    opacity: round(1 - fade),
    // CSS blurs about twice as much as the shader for the same number.
    filter: `blur(calc(${round((blur / 2) * height * unit)} * ${screen}))`,
  };
}

// Browsers can disagree about the last digits, and React wants the same text from
// the server and the browser.
function round(value: number) {
  return Math.round(value * 1e4) / 1e4;
}
