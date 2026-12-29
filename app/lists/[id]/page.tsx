import type { Metadata } from "next";
import { Suspense } from "react";
import { ListDetail } from "@/components/list-detail";
import { ListNotFound } from "@/components/list-not-found";
import { ListSkeleton } from "@/components/skeletons";
import { getUser } from "@/lib/auth";
import { getListCard, getListPath, readView } from "@/lib/list-link";
import { canEdit, getList } from "@/lib/list-store";
import { countBooks } from "@/lib/lists";
import { getShareMetadata } from "@/lib/share-metadata";

type Props = PageProps<"/lists/[id]">;

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { id } = await params;
  const found = await getList(id);
  if (!found) {
    return { title: "List not found · Shelved", robots: { index: false } };
  }

  const { list } = found;
  const { view } = await searchParams;
  const titles = list.books.slice(0, 3).map(({ title }) => title);
  return getShareMetadata({
    title: list.name,
    description:
      list.description ||
      `${countBooks(list.books.length)}${titles.length > 0 ? `, such as ${titles.join(", ")}` : ""}`,
    path: getListPath(id, readView(view)),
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

async function List({ params, searchParams }: Props) {
  const { id } = await params;
  const [found, user] = await Promise.all([getList(id), getUser()]);
  if (!found) return <ListNotFound />;

  const { list, ownerId } = found;
  return (
    <ListDetail
      key={id}
      list={list}
      initialView={readView((await searchParams).view)}
      canEdit={canEdit(user, ownerId)}
      canPublish={user !== null && user.isAdmin && user.id === ownerId}
    />
  );
}
