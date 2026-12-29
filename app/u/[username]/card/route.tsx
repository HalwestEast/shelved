import { CACHE } from "@/lib/cache-headers";
import { getListsBy } from "@/lib/list-store";
import { getProfile } from "@/lib/profiles";
import { drawCard } from "@/lib/share-card";

/** The picture for a link to someone's profile. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/u/[username]/card">,
) {
  const { username } = await params;
  const profile = await getProfile(username);
  if (!profile) return new Response("Not found", { status: 404 });

  const lists = await getListsBy(profile.userId, false);
  return drawCard({
    title: profile.name,
    subtitle: `${lists.length} ${lists.length === 1 ? "list" : "lists"} on Shelved`,
    // The first book of every list, then the second of every list, and so on.
    covers: [
      ...new Set(
        [0, 1, 2, 3, 4].flatMap((place) =>
          lists.map(({ covers }) => covers[place]),
        ),
      ),
    ],
    cache: CACHE.profile,
  });
}
