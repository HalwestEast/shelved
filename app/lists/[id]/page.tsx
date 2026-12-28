import type { Metadata } from "next";
import { Suspense } from "react";
import { ListDetail } from "@/components/list-detail";

export const metadata: Metadata = { title: "List · Shelved" };

export default function ListPage({ params }: PageProps<"/lists/[id]">) {
  return (
    // Books that fly to or from a shelf must not make the page wider.
    <main className="overflow-x-clip">
      <div className="page-width pt-10 pb-16">
        <Suspense fallback={<p>Loading…</p>}>
          {params.then(({ id }) => (
            <ListDetail key={id} id={id} />
          ))}
        </Suspense>
      </div>
    </main>
  );
}
