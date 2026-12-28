import type { Metadata } from "next";
import { ListForm } from "@/components/list-form";

export const metadata: Metadata = { title: "New list · Shelved" };

export default function NewListPage() {
  return (
    <main className="page-width pt-10 pb-16">
      <h1 className="border-b border-line pb-4 text-3xl font-light tracking-tight">
        New list
      </h1>
      <ListForm />
    </main>
  );
}
