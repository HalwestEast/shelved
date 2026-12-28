"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

// A native <dialog> that opens when it is rendered. To close it, stop rendering
// it. Esc, the Close button and a click outside all call onClose.
export function Modal({
  labelledBy,
  onClose,
  children,
}: {
  labelledBy: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // A layout effect cleans up before the dialog leaves the page, so the browser
  // can return focus to the button that opened it. It also closes the dialog
  // when Next.js hides this page to show another one. Otherwise the hidden
  // dialog would keep blocking clicks.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onClose={(event) => {
        // In development React runs effects twice, which closes and reopens the
        // dialog. Ignore that close.
        if (!event.currentTarget.open) onClose();
      }}
      // The content fills the dialog, so a click on the dialog element itself
      // can only be a click on the backdrop.
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="m-auto w-full max-w-2xl border border-line bg-background text-foreground backdrop:bg-black/50"
    >
      <form
        method="dialog"
        className="sticky top-0 z-10 flex justify-end bg-background px-3 pt-3 pb-2 sm:px-7 sm:pt-5"
      >
        <button className="flex h-10 cursor-pointer items-center gap-1.5 rounded-xs px-3 text-sm text-muted transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground motion-reduce:transition-none">
          <svg
            viewBox="0 0 16 16"
            width={14}
            height={14}
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
            aria-hidden="true"
          >
            <path d="m3 3 10 10M13 3 3 13" />
          </svg>
          Close
        </button>
      </form>

      <div className="px-6 pb-8 sm:px-10 sm:pb-10">{children}</div>
    </dialog>
  );
}
