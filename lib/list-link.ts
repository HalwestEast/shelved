import type { View } from "@/components/view-toggle";
import type { BookList } from "@/lib/lists";

// The view of a list is also in its address. So a link opens the list the way it
// was, and so does reloading the page.

export const LIST_VIEWS = [
  "shelf",
  "grid",
  "list",
] as const satisfies readonly View[];

/** Anything unknown in the address becomes a shelf, so old links keep working. */
export function readView(view: string | null): View {
  return LIST_VIEWS.find((known) => known === view) ?? "shelf";
}

/** The address of a list, such as "/lists/3b6d19f8e2a5704c?view=grid". */
export function getListPath(id: string, view: View = "shelf") {
  return `/lists/${id}${view === "shelf" ? "" : `?view=${view}`}`;
}

/** The picture that chat apps show with a link to a list. */
export function getListCard({
  id,
  updatedAt,
  owner,
}: Pick<BookList, "id" | "updatedAt" | "owner">) {
  // The picture is kept forever, so everything that can change it is in the
  // address: the list, and the name of its owner.
  const version = [Date.parse(updatedAt), owner?.name]
    .filter(Boolean)
    .join("-");
  return `/lists/${id}/card?${new URLSearchParams({ v: version })}`;
}
