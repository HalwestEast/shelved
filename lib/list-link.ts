import type { View } from "@/components/view-toggle";

// The view of a list is also in its address. So a link opens the list the way it
// was, and so does reloading the page.

export const LIST_VIEWS = [
  "shelf",
  "grid",
  "list",
] as const satisfies readonly View[];

/** Anything unknown in the address becomes a shelf, so old links keep working. */
export function readView(view: string | string[] | undefined): View {
  return LIST_VIEWS.find((known) => known === view) ?? "shelf";
}

/** The address of a list, such as "/lists/3b6d19f8e2a5704c?view=grid". */
export function getListPath(id: string, view: View) {
  return `/lists/${id}${view === "shelf" ? "" : `?view=${view}`}`;
}

/** The picture that chat apps show with a link to a list. */
export function getListCard({
  id,
  updatedAt,
}: {
  id: string;
  updatedAt: string;
}) {
  // A changed list gets another address, so nobody keeps the old picture.
  return `/lists/${id}/card?v=${Date.parse(updatedAt)}`;
}
