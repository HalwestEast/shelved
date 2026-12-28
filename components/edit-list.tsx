"use client";

import { ListForm } from "@/components/list-form";
import { ListNotFound } from "@/components/list-not-found";
import { useLists } from "@/lib/lists";

export function EditList({ id }: { id: string }) {
  const lists = useLists();
  if (!lists) return <p>Loading…</p>;

  const list = lists.find((candidate) => candidate.id === id);
  if (!list) return <ListNotFound />;

  return (
    <>
      <h1 className="border-b border-line pb-4 text-3xl font-light tracking-tight">
        Edit list
      </h1>
      <ListForm list={list} />
    </>
  );
}
