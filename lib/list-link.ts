import type { View } from "@/components/view-toggle";
import type { BookList } from "@/lib/lists";

// The address of a list, such as
// "/lists/modern-library-100-best-novels-2f9b6d10c7e3485a?view=grid".
//
// The name is only there for people: the id at the end decides which list opens.
// So a link keeps working when the list gets another name, and so do old links
// with only an id. The view is there so that a link, or reloading the page, opens
// the list the way it was.

export const LIST_VIEWS = [
  "shelf",
  "grid",
  "list",
] as const satisfies readonly View[];

/** Anything unknown in the address becomes a shelf, so old links keep working. */
export function readView(view: string | null): View {
  return LIST_VIEWS.find((known) => known === view) ?? "shelf";
}

type Named = Pick<BookList, "id" | "name">;

const MAX_SLUG_LENGTH = 60;

// Only the letters a to z and numbers. Browsers turn all others into long codes,
// such as "%D9%83", when someone copies the address.
function toSlug(name: string) {
  const slug = name
    .normalize("NFKD") // Splits "é" into an "e" and its accent.
    .replace(/[\p{M}'’]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (slug.length <= MAX_SLUG_LENGTH) return slug;
  // Stop after a whole word, unless the first word is already too long.
  const start = slug.slice(0, MAX_SLUG_LENGTH + 1);
  return start.slice(0, start.lastIndexOf("-")).slice(0, MAX_SLUG_LENGTH);
}

/** The part after "/lists/". Without a slug, such as for a name in Kurdish or
    Arabic, it is only the id. */
export function getListAddress({ id, name }: Named) {
  return [toSlug(name), id].filter(Boolean).join("-");
}

/** The id at the end of an address of a list, or null when there is none. */
export function readListId(address: string) {
  return address.match(/(?:^|[-/])([0-9a-f]{16})$/)?.[1] ?? null;
}

export function getListPath(list: Named, view: View = "shelf") {
  return `/lists/${getListAddress(list)}${view === "shelf" ? "" : `?view=${view}`}`;
}

export function getEditPath(list: Named) {
  return `${getListPath(list)}/edit`;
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
