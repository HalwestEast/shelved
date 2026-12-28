import Image from "next/image";
import { getCoverUrl } from "@/lib/cover-url";

// The whole cover in its own shape. Lists use Poster instead. There are only a
// few on a page, near the top, so they load straight away.
export function Cover({ src, className }: { src?: string; className: string }) {
  if (!src) {
    return (
      <span
        className={`flex aspect-2/3 items-end text-sm text-muted ${className}`}
      >
        No cover
      </span>
    );
  }
  return (
    <Image
      src={getCoverUrl(src)}
      unoptimized // It already is.
      alt=""
      width={160}
      height={240}
      loading="eager"
      className={`object-contain ${className}`}
    />
  );
}
