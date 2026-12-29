"use client";

import { useId, useLayoutEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { removeList } from "@/app/lists/actions";

const BUTTON =
  "h-10 cursor-pointer rounded-xs px-4 text-sm font-normal disabled:cursor-default disabled:opacity-40";

export function DeleteList({ id, name }: { id: string; name: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const textId = useId();

  // Next.js keeps this page in memory after leaving it. An open dialog would
  // keep blocking clicks there, so close it.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  return (
    <div className="mt-16 border-t border-line pt-6">
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className="cursor-pointer text-sm text-muted underline decoration-1 underline-offset-4 transition-colors hover:text-foreground"
      >
        Delete this list
      </button>

      <dialog
        ref={dialogRef}
        role="alertdialog"
        aria-labelledby={titleId}
        aria-describedby={textId}
        // The content fills the dialog, so a click on the dialog element itself
        // can only be a click outside it.
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="m-auto w-full max-w-md border border-line bg-background text-foreground backdrop:bg-black/50"
      >
        <div className="p-6 sm:p-8">
          <h2
            id={titleId}
            className="text-2xl font-light tracking-tight wrap-break-word"
          >
            Delete “<bdi>{name}</bdi>”?
          </h2>
          <p id={textId} className="mt-3 text-muted">
            Links to it will stop working. You can’t undo this.
          </p>
          <div className="mt-8 flex justify-end gap-2">
            {/* The first button gets the focus, so Enter doesn't delete. */}
            <form method="dialog">
              <button
                className={`${BUTTON} border border-line text-muted transition-colors hover:text-foreground`}
              >
                Cancel
              </button>
            </form>
            <form action={removeList.bind(null, id)}>
              <DeleteButton />
            </form>
          </div>
        </div>
      </dialog>
    </div>
  );
}

function DeleteButton() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className={`${BUTTON} bg-foreground text-background`}
    >
      {pending ? "Deleting…" : "Delete"}
    </button>
  );
}
