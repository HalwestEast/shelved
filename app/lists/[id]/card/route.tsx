import { CACHE } from "@/lib/cache-headers";
import { getList } from "@/lib/list-store";
import { countBooks } from "@/lib/lists";
import { drawCard } from "@/lib/share-card";

/** The picture for a link to a list. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/lists/[id]/card">,
) {
  const { id } = await params;
  const found = await getList(id);
  if (!found) return new Response("Not found", { status: 404 });

  const { list } = found;
  const by = list.owner ? `by ${list.owner.name}` : "on Shelved";
  return drawCard({
    title: list.name,
    subtitle: `${countBooks(list.books.length)} · ${by}`,
    covers: list.books.map(({ cover }) => cover),
    cache: CACHE.forever, // See getListCard for the version in the address.
  });
}
