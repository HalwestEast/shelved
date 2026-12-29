import type { Metadata } from "next";
import { Suspense } from "react";
import { ListDetail } from "@/components/list-detail";
import { ListNotFound } from "@/components/list-not-found";
import { ListSkeleton } from "@/components/skeletons";
import { getListAddress, getListCard, getListPath } from "@/lib/list-link";
import { getList, getPublishedLists } from "@/lib/list-store";
import { countBooks } from "@/lib/lists";
import { getShareMetadata } from "@/lib/share-metadata";

type Props = PageProps<"/lists/[id]">;

// This page is the same for everyone. The lists on the lists page are made during
// the build. Any other list is made at its first visit, and then kept until
// someone changes it. So don't ask here who is looking or for `searchParams`: that
// needs the server at every visit. ListDetail does both in the browser.
//
// `id` is the whole last part of the address, so also the name in front of the id.
export async function generateStaticParams() {
  const lists = await getPublishedLists();
  // Next.js needs at least one, also when the database is still empty.
  return lists.length > 0
    ? lists.map((list) => ({ id: getListAddress(list) }))
    : [{ id: "none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const found = await getList(id);
  if (!found) {
    return { title: "List not found · Shelved", robots: { index: false } };
  }

  const { list } = found;
  const titles = list.books.slice(0, 3).map(({ title }) => title);
  return getShareMetadata({
    title: list.name,
    description:
      list.description ||
      `${countBooks(list.books.length)}${titles.length > 0 ? `, such as ${titles.join(", ")}` : ""}`,
    path: getListPath(list),
    card: getListCard(list),
    isHidden: !list.onProfile && !list.published,
  });
}

export default function ListPage(props: Props) {
  return (
    // Books that fly to or from a shelf must not make the page wider.
    <main className="overflow-x-clip">
      <div className="page-width pt-10 pb-16">
        <Suspense fallback={<ListSkeleton />}>
          <List {...props} />
        </Suspense>
      </div>
    </main>
  );
}

async function List({ params }: Props) {
  const { id } = await params;
  const found = await getList(id);
  return found ? (
    <ListDetail key={found.list.id} list={found.list} />
  ) : (
    <ListNotFound />
  );
}
