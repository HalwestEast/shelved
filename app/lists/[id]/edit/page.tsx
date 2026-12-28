import type { Metadata } from "next";
import { Suspense } from "react";
import { EditList } from "@/components/edit-list";

export const metadata: Metadata = { title: "Edit list · Shelved" };

export default function EditListPage({
  params,
}: PageProps<"/lists/[id]/edit">) {
  return (
    <main className="page-width pt-10 pb-16">
      <Suspense fallback={<p>Loading…</p>}>
        {params.then(({ id }) => (
          <EditList key={id} id={id} />
        ))}
      </Suspense>
    </main>
  );
}
