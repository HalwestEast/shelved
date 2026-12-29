import { EagerLink } from "@/components/eager-link";
import { Poster } from "@/components/poster";
import { getListPath } from "@/lib/list-link";
import { countBooks, SUMMARY_COVERS, type ListSummary } from "@/lib/lists";

export function ListsOverview({ lists }: { lists: ListSummary[] }) {
  if (lists.length === 0) return <p className="text-muted">No lists yet.</p>;

  return (
    <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {lists.map((list) => (
        <li key={list.id} className="min-w-0">
          <ListCard list={list} />
        </li>
      ))}
    </ul>
  );
}

function ListCard({ list }: { list: ListSummary }) {
  return (
    <EagerLink href={getListPath(list)} className="group block">
      <CoverStack list={list} />
      <h2
        dir="auto"
        className="mt-3 text-lg leading-snug font-normal wrap-break-word group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4"
      >
        {list.name}
      </h2>
      <p className="mt-1 text-sm text-muted tabular-nums">
        {countBooks(list.bookCount)}
        {!list.onProfile && " · Only with the link"}
      </p>
      {list.description && (
        <p
          dir="auto"
          className="mt-1 line-clamp-2 text-sm wrap-break-word text-muted"
        >
          {list.description}
        </p>
      )}
    </EagerLink>
  );
}

// The first covers, each partly behind the one before it. Each cover is 1/4 of
// the width, and the other four share what is left. A short list is filled up
// with empty covers.
function CoverStack({ list }: { list: ListSummary }) {
  return (
    <div aria-hidden="true" className="relative isolate aspect-8/3">
      {Array.from({ length: SUMMARY_COVERS }, (_, index) => (
        <div
          key={index}
          className="absolute inset-y-0 w-1/4 shadow-[2px_0_6px_rgb(0_0_0/0.35)]"
          style={{
            insetInlineStart: `${(index * 75) / (SUMMARY_COVERS - 1)}%`,
            zIndex: SUMMARY_COVERS - index,
          }}
        >
          <Poster src={list.covers[index] ?? undefined} sizes="90px" />
        </div>
      ))}
    </div>
  );
}
