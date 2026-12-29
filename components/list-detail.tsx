"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { BookModal } from "@/components/book-modal";
import { BookText } from "@/components/book-summary";
import { Icon } from "@/components/icon";
import { ListNotFound } from "@/components/list-not-found";
import { ListShelf } from "@/components/list-shelf";
import { Modal } from "@/components/modal";
import { Poster } from "@/components/poster";
import { ViewToggle, type View } from "@/components/view-toggle";
import { preloadDescriptions } from "@/lib/descriptions";
import { useCoverFlip } from "@/lib/hooks/use-cover-flip";
import { restoreCovers } from "@/lib/restore-covers";
import {
  bookKey,
  countBooks,
  deleteList,
  useLists,
  type BookList,
  type ListBook,
} from "@/lib/lists";
import { timeAgo } from "@/lib/time-ago";

export function ListDetail({ id }: { id: string }) {
  const lists = useLists();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleted, setDeleted] = useState(false);

  if (!lists) return <p>Loading…</p>;
  // Avoids showing "List not found" while the browser moves to the lists page.
  if (deleted) return null;

  const list = lists.find((candidate) => candidate.id === id);
  if (!list) return <ListNotFound />;

  function handleDelete() {
    deleteList(id);
    setDeleted(true);
    router.replace("/lists");
  }

  return (
    <article>
      <div className="flex items-start justify-between gap-6">
        <h1
          dir="auto"
          className="min-w-0 flex-1 text-3xl font-light tracking-tight wrap-break-word"
        >
          {list.name}
        </h1>
        <Link
          href={`/lists/${id}/edit`}
          className="flex h-9 shrink-0 items-center rounded-xs border border-line px-4 text-sm font-normal text-muted transition-colors hover:text-foreground"
        >
          Edit list
        </Link>
      </div>
      {list.description && (
        <p
          dir="auto"
          className="mt-3 max-w-prose leading-relaxed wrap-break-word whitespace-pre-line text-muted"
        >
          {list.description}
        </p>
      )}

      <Books list={list} />

      <div className="mt-16 border-t border-line pt-4">
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="cursor-pointer text-sm text-muted transition-colors hover:text-foreground"
        >
          Delete list
        </button>
      </div>

      {confirming && (
        <DeleteModal
          list={list}
          onDelete={handleDelete}
          onClose={() => setConfirming(false)}
        />
      )}
    </article>
  );
}

/** The line of settings and the books below it. */
function Books({ list }: { list: BookList }) {
  const [view, setView] = useState<View>("shelf");
  // The book that is pulled out of the shelf, once one has been chosen.
  const [openId, setOpenId] = useState<string | null>(null);
  const [sound, setSound] = useState(false);
  const [details, setDetails] = useState<ListBook | null>(null);
  const { stageRef, flip } = useCoverFlip();

  useEffect(() => {
    preloadDescriptions(list.books);
    // If this fails, the books keep the covers they have.
    restoreCovers(list.books).catch(() => {});
  }, [list.books]);

  return (
    <>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 border-y border-line py-1 text-sm text-muted">
        <p className="py-2">
          {countBooks(list)} · Updated {timeAgo(list.updatedAt)}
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
            views={["shelf", "grid", "list"]}
            value={view}
            onChange={(next) => flip(() => setView(next))}
          />
        </div>
      </div>

      <div ref={stageRef} className="relative">
        {list.books.length === 0 && (
          <p className="mt-8 text-muted">
            No books yet. Edit the list to add some.
          </p>
        )}

        {view === "shelf" && (
          <ListShelf
            books={list.books}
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
            {list.books.map((book, index) => (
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

function DeleteModal({
  list,
  onDelete,
  onClose,
}: {
  list: BookList;
  onDelete: () => void;
  onClose: () => void;
}) {
  const titleId = useId();

  return (
    <Modal labelledBy={titleId} onClose={onClose}>
      <h2 id={titleId} className="text-2xl font-light tracking-tight">
        Delete “<bdi>{list.name}</bdi>”?
      </h2>
      <p className="mt-2 text-muted">This can’t be undone.</p>
      <div className="mt-6 flex gap-3 text-sm">
        <button
          type="button"
          onClick={onDelete}
          className="h-10 cursor-pointer rounded-xs bg-foreground px-4 font-normal text-background"
        >
          Delete list
        </button>
        <button
          type="button"
          onClick={onClose}
          className="h-10 cursor-pointer rounded-xs border border-line px-4 font-normal text-muted transition-colors hover:text-foreground"
        >
          Keep list
        </button>
      </div>
    </Modal>
  );
}
