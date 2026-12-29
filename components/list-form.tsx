"use client";

import { useRouter } from "next/navigation";
import {
  startTransition,
  useState,
  useTransition,
  type SubmitEvent,
} from "react";
import { saveList } from "@/app/lists/actions";
import { BookFinder } from "@/components/book-finder";
import { Select } from "@/components/select";
import { SortableBooks } from "@/components/sortable-books";
import { ViewToggle, type View } from "@/components/view-toggle";
import { useCoverFlip } from "@/lib/hooks/use-cover-flip";
import { getListPath } from "@/lib/list-link";
import {
  bookKey,
  compareBooks,
  SORTS,
  type BookList,
  type ListBook,
  type ListDraft,
  type Sort,
} from "@/lib/lists";

const FIELD =
  "block w-full rounded-xs border-b border-line bg-foreground/5 px-3 py-2 outline-none transition-colors focus:border-foreground";

/** Makes a new list, or edits the given one. */
export function ListForm({ list }: { list?: BookList }) {
  const router = useRouter();
  const [version, setVersion] = useState(0);

  // Next.js keeps this page in memory after leaving it. A new key replaces the
  // form with a fresh one, so the next visit doesn't show old text. Leaving any
  // other way than Save or Cancel keeps the draft.
  function leave(path: string) {
    startTransition(() => {
      router.replace(path);
      setVersion((current) => current + 1);
    });
  }

  return <Fields key={version} list={list} onLeave={leave} />;
}

function Fields({
  list,
  onLeave,
}: {
  list?: BookList;
  onLeave: (path: string) => void;
}) {
  const [books, setBooks] = useState<ListBook[]>(list?.books ?? []);
  const [ranked, setRanked] = useState(list?.ranked ?? false);
  const [view, setView] = useState<View>("list");
  // Empty once the order has been changed by hand.
  const [sort, setSort] = useState<Sort | "">("");
  // What is in the other fields. The browser keeps the text itself. This copy
  // only tells whether there is something to save.
  const [typed, setTyped] = useState({
    name: list?.name ?? "",
    description: list?.description ?? "",
    onProfile: list?.onProfile ?? true,
  });
  const [error, setError] = useState("");
  const [isSaving, startSaving] = useTransition();
  const { stageRef, flip } = useCoverFlip();
  const canSave = hasChanges({ ...typed, ranked, books }, list);

  function handleSort(value: string) {
    const newSort = value as Sort;
    setSort(newSort);
    setBooks((current) =>
      current.toSorted((a, b) => compareBooks(a, b, newSort)),
    );
  }

  function handleAdd(book: ListBook) {
    setSort("");
    setBooks((current) => [...current, book]);
  }

  function handleMove(key: string, index: number) {
    setSort("");
    setBooks((current) => {
      const book = current.find((other) => bookKey(other) === key);
      return book
        ? current.filter((other) => other !== book).toSpliced(index, 0, book)
        : current;
    });
  }

  function handleRemove(key: string) {
    setBooks((current) => current.filter((book) => bookKey(book) !== key));
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const draft = { ...readFields(event.currentTarget), ranked, books };
    setError("");
    startSaving(async () => {
      try {
        const saved = await saveList(draft, list?.id);
        if ("id" in saved) {
          onLeave(getListPath({ id: saved.id, name: draft.name }));
        } else setError(saved.error);
      } catch {
        setError("The list could not be saved. Check your connection.");
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      onChange={(event) => setTyped(readFields(event.currentTarget))}
      className="mt-6"
    >
      <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
        <div className="space-y-6">
          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-normal">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-foreground"
              />
              Name
            </span>
            <input
              name="name"
              dir="auto"
              required
              maxLength={100}
              // `required` alone would accept a name made only of spaces.
              pattern=".*\S.*"
              title="Enter a name"
              autoComplete="off"
              defaultValue={list?.name}
              className={FIELD}
            />
          </label>

          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={ranked}
              onChange={(event) => setRanked(event.target.checked)}
              className="size-4.5 cursor-pointer accent-foreground"
            />
            <span className="font-normal">Ranked list</span>
            <span className="ms-auto text-muted">
              Show position for each book.
            </span>
          </label>

          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="onProfile"
              defaultChecked={list?.onProfile ?? true}
              className="size-4.5 cursor-pointer accent-foreground"
            />
            <span className="font-normal">On my profile</span>
            <span className="ms-auto text-muted">
              Otherwise only with the link.
            </span>
          </label>
        </div>

        <label className="block">
          <span className="mb-2 block text-sm font-normal">Description</span>
          <textarea
            name="description"
            dir="auto"
            rows={5}
            maxLength={500}
            defaultValue={list?.description}
            className={`${FIELD} resize-y`}
          />
        </label>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <BookFinder books={books} onAdd={handleAdd} />

        <div className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm sm:w-auto">
          <div className="flex items-center gap-3">
            <ViewToggle
              views={["grid", "list"]}
              value={view}
              onChange={(next) => flip(() => setView(next))}
            />
            <Select label="Sort books by" value={sort} onChange={handleSort}>
              <option value="" disabled hidden>
                Sort by
              </option>
              {Object.entries(SORTS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onLeave(list ? getListPath(list) : "/profile")}
              className="h-10 cursor-pointer rounded-xs border border-line px-4 font-normal text-muted transition-colors hover:text-foreground"
            >
              Cancel
            </button>
            <button
              disabled={isSaving || !canSave}
              className="h-10 cursor-pointer rounded-xs bg-foreground px-4 font-normal text-background disabled:cursor-default disabled:opacity-40"
            >
              {isSaving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4">
          {error}
        </p>
      )}

      <div ref={stageRef} className="mt-8">
        {books.length > 0 ? (
          <SortableBooks
            books={books}
            ranked={ranked}
            view={view}
            onMove={handleMove}
            onRemove={handleRemove}
          />
        ) : (
          <p className="rounded-sm border border-line px-6 py-12 text-center text-muted">
            Your list is empty. Find a book above to add it.
          </p>
        )}
      </div>
    </form>
  );
}

function readFields(form: HTMLFormElement) {
  const data = new FormData(form);
  return {
    name: String(data.get("name")),
    description: String(data.get("description")),
    onProfile: data.has("onProfile"),
  };
}

/** Whether a list is different from the saved one. A new list only needs to have
    something in it. Without a name, the browser asks for one after Save. */
function hasChanges(draft: ListDraft, saved?: BookList) {
  const name = draft.name.trim();
  const description = draft.description.trim();
  if (!saved) return Boolean(name || description || draft.books.length > 0);

  const order = (books: ListBook[]) => books.map(bookKey).join();
  return (
    name !== saved.name ||
    description !== saved.description ||
    draft.ranked !== saved.ranked ||
    draft.onProfile !== saved.onProfile ||
    order(draft.books) !== order(saved.books)
  );
}
