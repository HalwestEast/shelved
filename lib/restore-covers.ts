import { loadSpineColors } from "@/lib/cover-color";
import { getCoverUrl } from "@/lib/cover-url";
import { replaceCovers, type ListBook } from "@/lib/lists";

// How many books to ask about at once.
const BATCH_SIZE = 40;

/**
 * Gives saved books the default cover from Hardcover, when they have another
 * one. It only finds something the first time.
 */
export async function restoreCovers(books: ListBook[]) {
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
    replaceCovers(new Map(loaded.flat()));
  }
}
