import "server-only";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { CACHE } from "@/lib/cache-headers";

// Draws the picture that WhatsApp, Telegram and others show with a link.

const WIDTH = 1200;
const HEIGHT = 630;
const MARGIN = 64;
const BLUR = 30; // how far a shadow reaches
const PLAIN_COLOR = "rgb(35, 40, 46)";

type Card = {
  title: string;
  /** The line below the title. */
  subtitle: string;
  covers: (string | null | undefined)[];
  /** How long browsers and the CDN may keep it. */
  cache: string;
};

// The library that draws text puts the letters of Kurdish, Arabic and Hebrew in
// the wrong order. Those cards have no text. The chat app writes the title next
// to the picture anyway.
const RIGHT_TO_LEFT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;

export async function drawCard({ title, subtitle, covers, cache }: Card) {
  const hasText = !RIGHT_TO_LEFT.test(title);
  const height = hasText ? 282 : 360;
  const maxBooks = hasText ? 5 : 4;
  const loaded = await Promise.all(
    covers
      .filter((cover) => typeof cover === "string")
      .slice(0, maxBooks)
      .map((address) => loadCover(address, height)),
  );
  const books = loaded.filter((book) => book !== null);

  const background = new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: `56px ${MARGIN}px`,
        color: "white",
        backgroundColor: books[0]?.color ?? PLAIN_COLOR,
        backgroundImage:
          "linear-gradient(160deg, rgba(255,255,255,0.12), rgba(0,0,0,0.3))",
      }}
    >
      <div
        style={{
          display: "block",
          maxWidth: WIDTH - 2 * MARGIN,
          fontSize: title.length > 40 ? 54 : 68,
          lineHeight: 1.15,
          letterSpacing: "-0.03em",
          lineClamp: 2,
        }}
      >
        {hasText && title}
      </div>
      <div
        style={{
          display: "block",
          maxWidth: WIDTH - 2 * MARGIN,
          marginTop: 18,
          fontSize: 30,
          lineHeight: 1.35,
          opacity: 0.75,
          lineClamp: 1,
        }}
      >
        {hasText && !RIGHT_TO_LEFT.test(subtitle) && subtitle}
      </div>
    </div>,
    { width: WIDTH, height: HEIGHT },
  );

  // The covers could be in the drawing above too, but that takes many seconds.
  const width = getCoverWidth(height);
  const shadow = await drawShadow(width, height);
  // Below the text the books stand on the edge. Otherwise they are centred.
  const top = hasText ? HEIGHT - height : (HEIGHT - height) / 2;
  const gap = Math.floor(
    (WIDTH - 2 * MARGIN - maxBooks * width) / (maxBooks - 1),
  );
  const rowWidth = books.length * (width + gap) - gap;
  const start = hasText ? MARGIN : Math.round((WIDTH - rowWidth) / 2);
  const layers = books.flatMap(({ image }, index) => {
    const left = start + index * (width + gap);
    return [
      // The shadow is a little lower than the book, and partly off the picture.
      { input: shadow, left: left - BLUR, top: top - BLUR + 8 },
      { input: image, left, top },
    ];
  });

  // WhatsApp ignores pictures that are too large. A JPEG is far smaller.
  const jpeg = await sharp(await background.arrayBuffer())
    .extend({ bottom: BLUR * 2, background: "black" }) // Room for the shadows.
    .composite(layers)
    .toBuffer()
    .then((picture) =>
      sharp(picture)
        .extract({ left: 0, top: 0, width: WIDTH, height: HEIGHT })
        .jpeg({ quality: 84 })
        .toBuffer(),
    );
  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      // A cover that didn't load in time may do so the next time.
      "Cache-Control": books.length < loaded.length ? CACHE.incomplete : cache,
    },
  });
}

function getCoverWidth(height: number) {
  return Math.round((height * 2) / 3);
}

/** Null when it doesn't load: a card with one book less is still a card. */
async function loadCover(address: string, height: number) {
  try {
    const answer = await fetch(address, { signal: AbortSignal.timeout(4000) });
    if (!answer.ok) return null;
    const image = await sharp(await answer.arrayBuffer())
      .resize(getCoverWidth(height), height)
      .png()
      .toBuffer();
    const { dominant } = await sharp(image).stats();
    return { image, color: darken(dominant) };
  } catch {
    return null;
  }
}

/** A soft black box, BLUR pixels larger than a book on every side. */
function drawShadow(width: number, height: number) {
  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0.6 },
    },
  })
    .extend({
      top: BLUR,
      bottom: BLUR,
      left: BLUR,
      right: BLUR,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .blur(BLUR / 2.5)
    .png()
    .toBuffer();
}

/** Dark enough for white text, but still the same colour. */
function darken({ r, g, b }: { r: number; g: number; b: number }) {
  const brightness = (0.21 * r + 0.72 * g + 0.07 * b) / 255;
  const factor = Math.min(1, 0.22 / Math.max(brightness, 0.01));
  const [red, green, blue] = [r, g, b].map((c) => Math.round(c * factor));
  return `rgb(${red}, ${green}, ${blue})`;
}
