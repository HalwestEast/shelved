import type { Metadata } from "next";
import { ListsOverview } from "@/components/lists-overview";

export const metadata: Metadata = { title: "Lists · Shelved" };

export default function ListsPage() {
  return (
    <main className="page-width pt-10 pb-16">
      {/* Only for screen readers, which use headings to find their way. */}
      <h1 className="sr-only">Lists</h1>
      <ListsOverview />
    </main>
  );
}
