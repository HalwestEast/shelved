import { loadSpineColors } from "@/lib/cover-color";
import { getCoverUrl } from "@/lib/cover-url";
import type { ListBook } from "@/lib/lists";

// How many books to ask about at once.
const BATCH_SIZE = 40;

/**
 * Looks for books that were saved with another cover than the default one on
 * Hardcover. Gives the better covers to `onFound`, by the id of the book.
 */
export async function restoreCovers(
  books: ListBook[],
  onFound: (covers: Map<string, string>) => void,
) {
  const onHardcover = books.filter(({ source }) => source === "Hardcover");
  const ids = [...new Set(onHardcover.map(({ id }) => id))];
  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const res = await fetch(`/api/covers?ids=${ids.slice(i, i + BATCH_SIZE)}`);
    if (!res.ok) return;
    const defaults: Record<string, string> = await res.json();

    const changes = new Map<string, string>();
    for (const { id, cover } of onHardcover) {
      if (defaults[id] && defaults[id] !== cover) changes.set(id, defaults[id]);
    }
    // Load them first, so they appear at once instead of leaving empty spots.
    const loaded = await Promise.all(
      [...changes].map(async (change) => {
        const image = new Image();
        image.src = getCoverUrl(change[1]);
        const works = await image.decode().then(
          () => true,
          () => false,
        );
        if (works) await loadSpineColors(image.src);
        return works ? [change] : [];
      }),
    );
    const covers = new Map(loaded.flat());
    if (covers.size > 0) onFound(covers);
  }
}
