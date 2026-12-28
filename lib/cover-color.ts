export type SpineColors = { color: string; textColor: string };

/** For books without a cover, and until the cover has loaded. */
export const PLAIN_SPINE: SpineColors = {
  color: "#46505a",
  textColor: "#fafaf9",
};

const WIDTH = 24;
const HEIGHT = 36;
// Brightness from 0 to 1. Text needs a contrast of 4.5, which light text has on
// colours up to DARK, and dark text has on colours above MEDIUM.
const DARK = 0.16;
const MEDIUM = 0.32;

type Rgb = [red: number, green: number, blue: number];

const cache = new Map<string, Promise<SpineColors>>();

/**
 * The main colour of a cover, and a text colour that is easy to read on it. The
 * image must come from our own address, or the browser won't let us read its
 * pixels. Images from next/image do.
 */
export function loadSpineColors(src: string): Promise<SpineColors> {
  let colors = cache.get(src);
  if (!colors) {
    colors = readImage(src).catch(() => {
      cache.delete(src); // Try again next time.
      return PLAIN_SPINE;
    });
    cache.set(src, colors);
  }
  return colors;
}

async function readImage(src: string): Promise<SpineColors> {
  const image = new Image();
  image.src = src;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return PLAIN_SPINE;
  context.drawImage(image, 0, 0, WIDTH, HEIGHT);
  let rgb = findMainColor(context.getImageData(0, 0, WIDTH, HEIGHT).data);

  // Neither light nor dark text is easy to read on a medium colour, such as red
  // or orange. Make those a little darker, for light text.
  const isLight = getLuminance(rgb) > MEDIUM;
  while (!isLight && getLuminance(rgb) > DARK) {
    rgb = rgb.map((value) => Math.floor(value * 0.97)) as Rgb;
  }

  return {
    color: `#${rgb.map((value) => value.toString(16).padStart(2, "0")).join("")}`,
    textColor: isLight ? "#1c1917" : "#fafaf9",
  };
}

function findMainColor(data: Uint8ClampedArray): Rgb {
  // Put similar pixels in the same group by rounding their colour.
  const groups = new Map<string, { sum: Rgb; pixels: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const rgb: Rgb = [data[i], data[i + 1], data[i + 2]];
    const key = rgb.map((value) => value >> 5).join();
    const group = groups.get(key) ?? { sum: [0, 0, 0], pixels: 0 };
    rgb.forEach((value, channel) => (group.sum[channel] += value));
    group.pixels++;
    groups.set(key, group);
  }

  let main: Rgb = [0, 0, 0];
  let highest = 0;
  for (const { sum, pixels } of groups.values()) {
    const rgb = sum.map((value) => Math.round(value / pixels)) as Rgb;
    // Vivid colours count for more, or most spines would be grey.
    const vividness = (Math.max(...rgb) - Math.min(...rgb)) / 255;
    const score = pixels * (1 + 3 * vividness);
    if (score > highest) [main, highest] = [rgb, score];
  }
  return main;
}

/** How bright a colour looks, from 0 to 1, as defined by the WCAG guidelines. */
function getLuminance(rgb: Rgb) {
  const [red, green, blue] = rgb.map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
