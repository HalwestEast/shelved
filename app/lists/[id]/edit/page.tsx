import type { Metadata } from "next";
import { Suspense } from "react";
import { DeleteList } from "@/components/delete-list";
import { ListForm } from "@/components/list-form";
import { ListNotFound } from "@/components/list-not-found";
import { ListFormSkeleton } from "@/components/skeletons";
import { requireUser } from "@/lib/auth";
import { canEdit, getList } from "@/lib/list-store";

export const metadata: Metadata = { title: "Edit list · Shelved" };

export default function EditListPage({
  params,
}: PageProps<"/lists/[id]/edit">) {
  return (
    <main className="page-width pt-10 pb-16">
      <Suspense
        fallback={
          <>
            <Title />
            <ListFormSkeleton />
          </>
        }
      >
        {params.then(({ id }) => (
          <EditList key={id} address={id} />
        ))}
      </Suspense>
    </main>
  );
}

function Title() {
  return (
    <h1 className="border-b border-line pb-4 text-3xl font-light tracking-tight">
      Edit list
    </h1>
  );
}

async function EditList({ address }: { address: string }) {
  const user = await requireUser();
  const found = await getList(address);
  if (!found || !canEdit(user, found.ownerId)) return <ListNotFound />;

  return (
    <>
      <Title />
      <ListForm list={found.list} />
      <DeleteList id={found.list.id} name={found.list.name} />
    </>
  );
}
