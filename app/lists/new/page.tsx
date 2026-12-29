import type { Metadata } from "next";
import { Suspense } from "react";
import { ListForm } from "@/components/list-form";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "New list · Shelved" };

export default function NewListPage() {
  return (
    <main className="page-width pt-10 pb-16">
      <Suspense fallback={<p>Loading…</p>}>
        <NewList />
      </Suspense>
    </main>
  );
}

async function NewList() {
  await requireUser();

  return (
    <>
      <h1 className="border-b border-line pb-4 text-3xl font-light tracking-tight">
        New list
      </h1>
      <ListForm />
    </>
  );
}
