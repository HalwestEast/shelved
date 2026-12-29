"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { publishList } from "@/app/lists/actions";
import { BookModal } from "@/components/book-modal";
import { BookText } from "@/components/book-summary";
import { Icon } from "@/components/icon";
import { ListShelf } from "@/components/list-shelf";
import { Poster } from "@/components/poster";
import { ShareButton } from "@/components/share-button";
import { LateViewSkeleton, PickView } from "@/components/skeletons";
import { ViewToggle, type View } from "@/components/view-toggle";
import { useCoverFlip } from "@/lib/hooks/use-cover-flip";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { useKnownUser } from "@/lib/known-user";
import {
  getEditPath,
  getListCard,
  getListPath,
  LIST_VIEWS,
  readListId,
  readView,
} from "@/lib/list-link";
import { restoreCovers } from "@/lib/restore-covers";
import { bookKey, countBooks, type BookList, type ListBook } from "@/lib/lists";
import { timeAgo } from "@/lib/time-ago";
import { preloadDetails } from "@/lib/use-book-details";

const LINK =
  "text-foreground underline decoration-1 underline-offset-4 cursor-pointer";

const subscribe = () => () => {};

/**
 * The view in the address of this list. Null on the server and in the render that
 * hydrates its HTML: that is made once for everyone, so it can't know it.
 */
function useViewInAddress(id: string) {
  return useSyncExternalStore(
    subscribe,
    () =>
      // After a click on a link, the address changes a moment later than the
      // page. Links on this site always open the shelf.
      readListId(location.pathname) === id
        ? readView(new URLSearchParams(location.search).get("view"))
        : "shelf",
    () => null,
  );
}

/** Everything about a list. It is the same for everyone until it is in the
    browser, so that the server has to make it only once. */
export function ListDetail({ list }: { list: BookList }) {
  const { id, name, owner, source } = list;
  const viewInAddress = useViewInAddress(id);
  const [chosenView, setChosenView] = useState<View | null>(null);
  const view = chosenView ?? viewInAddress;
  const path = getListPath(list, view ?? "shelf");

  // These only decide which links to show. The server checks everything again.
  const user = useKnownUser();
  const isOwner = user !== null && user.username === owner?.username;
  const canEdit = isOwner || (owner === null && user?.isAdmin === true);
  const canPublish = isOwner && user.isAdmin;

  // The way back to where the list is. Someone who got a link to a list that is
  // only on a profile didn't come from there, so they get none.
  let back: { href: string; label: string } | null = null;
  if (list.published || !owner) back = { href: "/lists", label: "All lists" };
  else if (isOwner) back = { href: "/profile", label: owner.name };

  // Keep the name and the view in the address the same as on the page. This doesn't
  // load anything, and the Back button still goes to the page before this one.
  const isKnown = view !== null;
  useEffect(() => {
    if (isKnown && location.pathname + location.search !== path) {
      history.replaceState(null, "", path);
    }
  }, [isKnown, path]);

  return (
    <article>
      {/* The row is always there, also without a link. The browser only knows
          who the owner is a moment later, and then the title must not move. */}
      <div className="-mt-2 mb-4 flex h-9 items-center">
        {back && (
          <Link
            href={back.href}
            className="flex h-full min-w-0 items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
          >
            <Icon name="back" />
            <bdi className="truncate">{back.label}</bdi>
          </Link>
        )}
      </div>
      <div className="flex items-start justify-between gap-6">
        <h1
          dir="auto"
          className="min-w-0 text-3xl font-light tracking-tight wrap-break-word"
        >
          {name}
        </h1>
        <ShareButton title={name} path={path} card={getListCard(list)} />
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {owner && (
          <span>
            By{" "}
            <Link href={`/u/${owner.username}`} className={LINK}>
              <bdi>{owner.name}</bdi>
            </Link>
          </span>
        )}
        {source && (
          <span>
            From{" "}
            <a href={source.url} target="_blank" className={LINK}>
              {source.name}
            </a>
          </span>
        )}
        {canEdit && (
          <Link href={getEditPath(list)} className={LINK}>
            Edit
          </Link>
        )}
        {canPublish && (
          <form action={publishList.bind(null, id, !list.published)}>
            <button className={LINK}>
              {list.published
                ? "Take off the lists page"
                : "Put on the lists page"}
            </button>
          </form>
        )}
      </p>
      {list.description && (
        <p
          dir="auto"
          className="mt-3 max-w-prose leading-relaxed wrap-break-word whitespace-pre-line text-muted"
        >
          {list.description}
        </p>
      )}

      <Books list={list} view={view} onViewChange={setChosenView} />
    </article>
  );
}

/** The line of settings and the books below it. */
function Books({
  list,
  view: knownView,
  onViewChange,
}: {
  list: BookList;
  /** Null when it isn't known yet: see useViewInAddress. */
  view: View | null;
  onViewChange: (view: View) => void;
}) {
  // The book that is pulled out of the shelf, once one has been chosen.
  const [openId, setOpenId] = useState<string | null>(null);
  const [details, setDetails] = useState<ListBook | null>(null);
  const [sound, setSound] = useState(false);
  const [betterCovers, setBetterCovers] = useState(new Map<string, string>());
  const { stageRef, flip } = useCoverFlip();

  // Almost everyone gets the shelf, so that is what the server makes. For the few
  // links to another view, `data-view` hides the shelf behind a skeleton until
  // that view is here.
  const isWaiting = knownView === null;
  const view = knownView ?? "shelf";

  const books = useMemo(
    () =>
      list.books.map((book) =>
        book.source === "Hardcover" && betterCovers.has(book.id)
          ? { ...book, cover: betterCovers.get(book.id) }
          : book,
      ),
    [list.books, betterCovers],
  );

  useEffect(() => {
    preloadDetails(list.books);
    // If this fails, the books keep the covers they have.
    restoreCovers(list.books, (found) =>
      setBetterCovers((current) => new Map([...current, ...found])),
    ).catch(() => {});
  }, [list.books]);

  return (
    <div
      id="books"
      data-view={view}
      suppressHydrationWarning // PickView may change data-view.
      className="group/books"
    >
      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 border-y border-line py-1 text-sm text-muted">
        <p className="py-2">
          {countBooks(books.length)}
          <Updated date={list.updatedAt} />
        </p>
        <div className="flex">
          {view === "shelf" && (
            <button
              type="button"
              aria-label="Sound"
              title={sound ? "Turn sound off" : "Turn sound on"}
              aria-pressed={sound}
              onClick={() => setSound(!sound)}
              className="flex size-9 cursor-pointer items-center justify-center rounded-xs text-muted transition-colors hover:text-foreground aria-pressed:text-foreground"
            >
              <Icon name={sound ? "soundOn" : "soundOff"} />
            </button>
          )}
          <ViewToggle
            views={LIST_VIEWS}
            value={view}
            onChange={(next) => flip(() => onViewChange(next))}
          />
        </div>
      </div>

      <div ref={stageRef} className="relative">
        {books.length === 0 && <p className="mt-8 text-muted">No books yet.</p>}

        {isWaiting && <LateViewSkeleton />}
        {view === "shelf" && (
          <div
            className={
              isWaiting ? "hidden group-data-[view=shelf]/books:block" : ""
            }
          >
            <ListShelf
              books={books}
              ranked={list.ranked}
              openId={openId}
              onOpen={setOpenId}
              sound={sound}
              onShowDetails={setDetails}
            />
          </div>
        )}
        {view !== "shelf" && (
          <ol
            data-line
            className={
              view === "grid"
                ? "grid grid-cols-3 content-start gap-x-4 gap-y-5 pt-8 sm:grid-cols-4 md:grid-cols-5"
                : "divide-y divide-line"
            }
          >
            {books.map((book, index) => (
              <li
                key={bookKey(book)}
                data-line
                title={view === "grid" ? book.title : undefined}
                className={
                  view === "grid"
                    ? "flex flex-col-reverse gap-2"
                    : "flex items-center gap-4 py-3"
                }
              >
                {list.ranked && (
                  <span
                    data-fade-in
                    className={`text-center tabular-nums ${view === "grid" ? "text-sm" : "min-w-8 text-muted"}`}
                  >
                    {index + 1}
                  </span>
                )}
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setDetails(book)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 text-start decoration-1 underline-offset-4 hover:[&_bdi]:underline"
                >
                  <Poster
                    src={book.cover}
                    alt={view === "grid" ? book.title : ""}
                    className={view === "grid" ? "w-full" : "w-12 shrink-0"}
                  />
                  {view === "list" && <BookText book={book} />}
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>

      {isWaiting && <PickView id="books" />}
      {details && (
        <BookModal
          book={details}
          source={details.source}
          onClose={() => setDetails(null)}
        />
      )}
    </div>
  );
}

/** Only in the browser: the page can be days old, and "today" would be wrong. */
function Updated({ date }: { date: string }) {
  return useHydrated() && ` · Updated ${timeAgo(date)}`;
}
