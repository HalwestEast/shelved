"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { publishList } from "@/app/lists/actions";
import { BookModal } from "@/components/book-modal";
import { BookText } from "@/components/book-summary";
import { Icon } from "@/components/icon";
import { ListShelf } from "@/components/list-shelf";
import { Poster } from "@/components/poster";
import { ShareButton } from "@/components/share-button";
import { ViewToggle, type View } from "@/components/view-toggle";
import { preloadDescriptions } from "@/lib/descriptions";
import { useCoverFlip } from "@/lib/hooks/use-cover-flip";
import { getListCard, getListPath, LIST_VIEWS } from "@/lib/list-link";
import { restoreCovers } from "@/lib/restore-covers";
import { bookKey, countBooks, type BookList, type ListBook } from "@/lib/lists";
import { timeAgo } from "@/lib/time-ago";

const LINK =
  "text-foreground underline decoration-1 underline-offset-4 cursor-pointer";

export function ListDetail({
  list,
  initialView,
  canEdit,
  canPublish,
}: {
  list: BookList;
  /** The view in the address of the page. */
  initialView: View;
  canEdit: boolean;
  canPublish: boolean;
}) {
  const { id, name, owner, source } = list;
  const [view, setView] = useState(initialView);
  const path = getListPath(id, view);

  // Keep the view in the address the same as on the page. This doesn't load
  // anything, and the Back button still goes to the page before this one.
  useEffect(() => {
    if (location.pathname + location.search !== path) {
      history.replaceState(null, "", path);
    }
  }, [path]);

  return (
    <article>
      <Link
        href={owner && !list.published ? `/u/${owner.username}` : "/lists"}
        className="-mt-2 mb-4 inline-flex h-9 items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
      >
        <Icon name="back" />
        {owner && !list.published ? <bdi>{owner.name}</bdi> : "All lists"}
      </Link>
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
          <Link href={`/lists/${id}/edit`} className={LINK}>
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

      <Books list={list} view={view} onViewChange={setView} />
    </article>
  );
}

/** The line of settings and the books below it. */
function Books({
  list,
  view,
  onViewChange,
}: {
  list: BookList;
  view: View;
  onViewChange: (view: View) => void;
}) {
  // The book that is pulled out of the shelf, once one has been chosen.
  const [openId, setOpenId] = useState<string | null>(null);
  const [details, setDetails] = useState<ListBook | null>(null);
  const [sound, setSound] = useState(false);
  const [betterCovers, setBetterCovers] = useState(new Map<string, string>());
  const { stageRef, flip } = useCoverFlip();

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
    preloadDescriptions(list.books);
    // If this fails, the books keep the covers they have.
    restoreCovers(list.books, (found) =>
      setBetterCovers((current) => new Map([...current, ...found])),
    ).catch(() => {});
  }, [list.books]);

  return (
    <>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 border-y border-line py-1 text-sm text-muted">
        <p className="py-2">
          {countBooks(books.length)} · Updated{" "}
          {/* The server can be in another time zone, where it is another day. */}
          <span suppressHydrationWarning>{timeAgo(list.updatedAt)}</span>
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

        {view === "shelf" && (
          <ListShelf
            books={books}
            ranked={list.ranked}
            openId={openId}
            onOpen={setOpenId}
            sound={sound}
            onShowDetails={setDetails}
          />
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

      {details && <BookModal book={details} onClose={() => setDetails(null)} />}
    </>
  );
}
