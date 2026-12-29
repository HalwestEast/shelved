import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ListsOverview } from "@/components/lists-overview";
import { ListsOverviewSkeleton } from "@/components/skeletons";
import { getPublishedLists } from "@/lib/list-store";

export const metadata: Metadata = { title: "Lists · Shelved" };

// Only lists that an admin has published. Everyone else's are on their profile.
export default function ListsPage() {
  return (
    <main className="page-width pt-10 pb-16">
      {/* Only for screen readers, which use headings to find their way. */}
      <h1 className="sr-only">Lists</h1>
      <Suspense fallback={<ListsOverviewSkeleton />}>
        <PublishedLists />
      </Suspense>
    </main>
  );
}

async function PublishedLists() {
  await connection(); // Ask the database at every visit, not during the build.
  return <ListsOverview lists={await getPublishedLists()} />;
}
