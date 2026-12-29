import type { ReactNode } from "react";
import { InlineScript } from "@/components/inline-script";
import { LIST_VIEWS } from "@/lib/list-link";

// Quiet grey shapes in the place of what is still loading. Each one has the same
// spacing and text sizes as the real thing, so nothing moves when that arrives.
// If you change a component, change its skeleton too.

const GREY = "rounded-xs bg-foreground/5";

/** Fades all shapes inside it slowly in and out, together. */
function Pulse({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      className={`animate-pulse motion-reduce:animate-none ${className}`}
    >
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

function Box({ className }: { className: string }) {
  return <div className={`${GREY} ${className}`} />;
}

/** A bar inside a line of text. The line is as high as with real text. */
function Bar({ className }: { className: string }) {
  return (
    <span
      className={`inline-block h-[0.7em] max-w-full align-middle ${GREY} ${className}`}
    />
  );
}

/** See ListsOverview. */
export function ListsOverviewSkeleton({
  count = 6,
  withText = true,
}: {
  count?: number;
  /** Whether the lists have a description, like the ones on the lists page. */
  withText?: boolean;
}) {
  return (
    <Pulse>
      <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }, (_, index) => (
          <div key={index}>
            <Box className="aspect-8/3" />
            <p className="mt-3 text-lg leading-snug">
              <Bar className={index % 2 === 0 ? "w-3/4" : "w-1/2"} />
            </p>
            <p className="mt-1 text-sm">
              <Bar className="w-14" />
            </p>
            {withText && (
              <p className="mt-1 text-sm">
                <Bar className="w-full" />
                <Bar className="w-2/3" />
              </p>
            )}
          </div>
        ))}
      </div>
    </Pulse>
  );
}

/** See ProfileView. */
export function ProfileSkeleton({ isOwn = false }: { isOwn?: boolean }) {
  return (
    <>
      <Pulse className="border-b border-line pb-8">
        <div className="flex justify-between gap-x-6 gap-y-5 max-sm:flex-col sm:items-start">
          <div>
            <p className="text-3xl">
              <Bar className="w-48" />
            </p>
            <p className="mt-1 text-sm">
              <Bar className="w-24" />
            </p>
          </div>
          {isOwn && (
            <div className="flex flex-wrap gap-2">
              <Box className="h-10 w-28" />
              <Box className="h-10 w-27" />
              <Box className="h-10 w-23" />
            </div>
          )}
        </div>
      </Pulse>
      <div className="mt-8">
        <ListsOverviewSkeleton count={3} withText={false} />
      </div>
    </>
  );
}

/** See ListDetail. */
export function ListSkeleton() {
  return (
    <Pulse>
      {/* The row of the link back. Not everyone gets that link. */}
      <div className="-mt-2 mb-4 h-9" />
      <div className="flex items-start justify-between gap-6">
        <p className="min-w-0 flex-1 text-3xl">
          <Bar className="w-3/5" />
        </p>
        <Box className="h-10 w-23" />
      </div>
      <p className="mt-2 text-sm">
        <Bar className="w-32" />
      </p>
      <p className="mt-3 max-w-prose leading-relaxed">
        <Bar className="w-full" />
        <Bar className="w-1/2" />
      </p>
      <div className="mt-8 flex items-center justify-between border-y border-line py-1 text-sm">
        <p className="py-2">
          <Bar className="w-36" />
        </p>
        <Box className="h-6 w-28" />
      </div>
      <BooksSkeleton />
    </Pulse>
  );
}

/**
 * The server makes the page of a list before anyone asks for it, so it can't know
 * which view the address asks for. This puts it in the `data-view` of an element,
 * before the browser shows that element.
 */
export function PickView({ id }: { id: string }) {
  const script = `{
    const view = new URLSearchParams(location.search).get("view");
    const books = document.getElementById("${id}");
    if (books && ${JSON.stringify(LIST_VIEWS)}.includes(view)) books.dataset.view = view;
  }`;
  return <InlineScript html={script} />;
}

/** The books of a list, in the view of the address. Links on this site always
    open the shelf. */
function BooksSkeleton() {
  return (
    <>
      <div
        id="books-skeleton"
        data-view="shelf"
        suppressHydrationWarning // The script below may change data-view.
        className="group/books"
      >
        <div className="hidden group-data-[view=shelf]/books:block">
          <ShelfSkeleton />
        </div>
        <OtherViewsSkeleton />
      </div>
      <PickView id="books-skeleton" />
    </>
  );
}

/** The grid and the list. Each one only shows when `data-view` asks for it. */
function OtherViewsSkeleton() {
  return (
    <>
      <div className="hidden grid-cols-3 gap-x-4 gap-y-5 pt-8 group-data-[view=grid]/books:grid sm:grid-cols-4 md:grid-cols-5">
        {Array.from({ length: 15 }, (_, index) => (
          <Box key={index} className="aspect-2/3" />
        ))}
      </div>
      <div className="hidden divide-y divide-line group-data-[view=list]/books:block">
        {Array.from({ length: 8 }, (_, index) => (
          <BookRow key={index} />
        ))}
      </div>
    </>
  );
}

/** For the moment before ListDetail can show another view than the shelf. */
export function LateViewSkeleton() {
  return (
    <Pulse className="group-data-[view=shelf]/books:hidden">
      <OtherViewsSkeleton />
    </Pulse>
  );
}

/** See ListShelf. The first book is pulled out, and the others are closed. */
export function ShelfSkeleton({ count = 20 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="pt-6">
      <div className="relative flex h-91 items-center gap-[3px] overflow-hidden max-sm:ps-7 sm:justify-center-safe">
        <div className="absolute inset-x-0 bottom-8 border-t border-line" />
        <Box className="me-[13px] h-75 w-50 shrink-0" />
        {Array.from({ length: Math.min(count, 20) - 1 }, (_, index) => (
          <Box key={index} className="h-75 w-8 shrink-0" />
        ))}
      </div>
      <div className="min-h-24 pb-4 text-center">
        <p>
          <Bar className="w-44" />
        </p>
        <p className="mt-0.5 text-sm">
          <Bar className="w-28" />
        </p>
      </div>
    </div>
  );
}

function FieldSkeleton({ className = "h-[41px]" }: { className?: string }) {
  return (
    <div>
      <p className="mb-2 text-sm">
        <Bar className="w-16" />
      </p>
      <Box className={className} />
    </div>
  );
}

/** See ListForm. A new list has no books yet. */
export function ListFormSkeleton({ isNew = false }: { isNew?: boolean }) {
  return (
    <Pulse className="mt-6">
      <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
        <div className="space-y-6">
          <FieldSkeleton />
          {["w-20", "w-24"].map((width) => (
            <div key={width} className="flex items-center gap-3 text-sm">
              <Box className="size-4.5" />
              <p>
                <Bar className={width} />
              </p>
            </div>
          ))}
        </div>
        <FieldSkeleton className="h-[137px]" />
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <Box className="h-10 min-w-0 flex-1 basis-72 sm:max-w-md" />
        <div className="flex w-full items-center justify-between gap-x-6 sm:w-auto">
          <Box className="h-9 w-40" />
          <Box className="h-10 w-36" />
        </div>
      </div>
      <div className="mt-8">
        {isNew ? (
          // The text in here takes two lines on a phone.
          <div className="h-[146px] rounded-sm border border-line sm:h-[122px]" />
        ) : (
          <div className="divide-y divide-line border border-line">
            {[0, 1, 2, 3].map((row) => (
              <BookRow key={row} className="ps-14" />
            ))}
          </div>
        )}
      </div>
    </Pulse>
  );
}

/** See ProfileForm. */
export function ProfileFormSkeleton() {
  return (
    <Pulse className="mt-8">
      <div className="space-y-6">
        <FieldSkeleton />
        <div>
          <FieldSkeleton />
          <p className="mt-2 text-sm">
            <Bar className="w-full" />
            <Bar className="w-1/3" />
          </p>
        </div>
        <FieldSkeleton className="h-[113px]" />
        <div className="flex gap-2">
          <Box className="h-10 w-16" />
          <Box className="h-10 w-20" />
        </div>
      </div>
    </Pulse>
  );
}

/** See BookSummary: a small cover with two lines of text. */
function BookRow({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-4 py-3 ${className}`}>
      <Box className="aspect-2/3 w-12 shrink-0" />
      <div className="min-w-0 flex-1">
        <p>
          <Bar className="w-1/2" />
        </p>
        <p className="text-sm">
          <Bar className="w-1/3" />
        </p>
      </div>
    </div>
  );
}

/** Search results in the menu of BookFinder, which says itself that it loads. */
export function BookRowsSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse motion-reduce:animate-none"
    >
      {[0, 1, 2].map((row) => (
        <BookRow key={row} className="border-t border-line px-3 py-2!" />
      ))}
    </div>
  );
}

/** Books on the search page. See BookItem. */
export function BookGridSkeleton() {
  return (
    <Pulse>
      <p className="border-b border-line pb-2 text-sm">
        <Bar className="w-32" />
      </p>
      <div className="mt-6 grid grid-cols-2 gap-8 md:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index}>
            <Box className="mb-2 aspect-2/3 w-40" />
            <p>
              <Bar className="w-32" />
            </p>
            <p className="text-sm">
              <Bar className="w-24" />
            </p>
            <p className="text-sm">
              <Bar className="w-10" />
            </p>
          </div>
        ))}
      </div>
    </Pulse>
  );
}

/** A number or a word, for next to something else that says it is loading. */
export function WordSkeleton() {
  return (
    <span
      aria-hidden="true"
      className="animate-pulse motion-reduce:animate-none"
    >
      <Bar className="w-8" />
    </span>
  );
}

/** A paragraph. It takes its size from the text around it. */
export function ParagraphSkeleton() {
  return (
    <Pulse>
      {["w-full", "w-11/12", "w-full", "w-2/3"].map((width, index) => (
        <p key={index}>
          <Bar className={width} />
        </p>
      ))}
    </Pulse>
  );
}
