import type { Metadata } from "next";
import { ListsOverview } from "@/components/lists-overview";
import { getPublishedLists } from "@/lib/list-store";

export const metadata: Metadata = { title: "Lists · Shelved" };

// This page is the same for everyone, so it is made once and then kept, until an
// admin changes one of the lists on it. With this line the build fails when
// something here needs the server at every visit.
export const ensureStatic = "navigation";

// Only lists that an admin has published. Everyone else's are on their profile.
export default async function ListsPage() {
  return (
    <main className="page-width pt-10 pb-16">
      {/* Only for screen readers, which use headings to find their way. */}
      <h1 className="sr-only">Lists</h1>
      <ListsOverview lists={await getPublishedLists()} />
    </main>
  );
}
