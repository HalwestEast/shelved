import type { Metadata } from "next";
import Link from "next/link";
import { ListsOverview } from "@/components/lists-overview";

export const metadata: Metadata = { title: "Lists · Shelved" };

export default function ListsPage() {
  return (
    <main className="page-width pt-10 pb-16">
      <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
        <h1 className="text-3xl font-light tracking-tight">Lists</h1>
        <Link
          href="/lists/new"
          className="flex h-9 items-center rounded-xs bg-foreground px-4 text-sm font-normal text-background"
        >
          New list
        </Link>
      </div>
      <ListsOverview />
    </main>
  );
}
