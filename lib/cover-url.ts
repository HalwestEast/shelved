import { getImageProps } from "next/image";

// How wide a cover is drawn at most, in pixels.
const WIDTH = 200;
const HEIGHT = 300;

/**
 * The address of a cover for the homepage, where books are larger. The usual
 * quality of 75 looks the same there, and is half the download of 90.
 */
export function getHomeCoverUrl(cover: string) {
  return getImageProps({ src: cover, alt: "", width: 320, height: 480 }).props
    .src;
}

/**
 * The address of a sharp copy of a cover, made by Next.js from the original.
 * Every view of a list and the pop-up use this same copy. Once it has loaded,
 * the cover is there straight away everywhere.
 */
export function getCoverUrl(cover: string) {
  // `src` is the copy for sharp screens, which is twice as wide.
  return getImageProps({
    src: cover,
    alt: "",
    width: WIDTH,
    height: HEIGHT,
    quality: 90,
  }).props.src;
}
