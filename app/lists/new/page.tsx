import type { Metadata } from "next";
import { Suspense } from "react";
import { ListForm } from "@/components/list-form";
import { RememberUser } from "@/components/remember-user";
import { ListFormSkeleton } from "@/components/skeletons";
import { requireUser } from "@/lib/auth";
import { getOwnProfile } from "@/lib/profiles";

export const metadata: Metadata = { title: "New list · Shelved" };

export default function NewListPage() {
  return (
    <main className="page-width pt-10 pb-16">
      <h1 className="border-b border-line pb-4 text-3xl font-light tracking-tight">
        New list
      </h1>
      <Suspense fallback={<ListFormSkeleton isNew />}>
        <NewList />
      </Suspense>
    </main>
  );
}

async function NewList() {
  const user = await requireUser();
  const { username } = await getOwnProfile(user);
  return (
    <>
      {/* People come here right after they have logged in. */}
      <RememberUser username={username} isAdmin={user.isAdmin} />
      <ListForm />
    </>
  );
}
