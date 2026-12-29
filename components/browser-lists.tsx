"use client";

import { useState, useTransition } from "react";
import { moveList } from "@/app/lists/actions";
import { moveBrowserLists, useBrowserListCount } from "@/lib/browser-lists";

/** Offers to move the lists from before there were accounts. */
export function BrowserLists() {
  const count = useBrowserListCount();
  const [isMoving, startMoving] = useTransition();
  const [failed, setFailed] = useState(false);
  if (count === 0) return null;

  return (
    <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-sm border border-line px-5 py-4 text-sm">
      <p role="status">
        {failed
          ? "Not every list could be moved. Please try again."
          : `${count} ${count === 1 ? "list is" : "lists are"} saved only in this browser.`}
      </p>
      <button
        type="button"
        disabled={isMoving}
        onClick={() =>
          startMoving(async () => {
            setFailed(false);
            const isDone = await moveBrowserLists(moveList).catch(() => false);
            setFailed(!isDone);
          })
        }
        className="h-10 cursor-pointer rounded-xs bg-foreground px-4 font-normal text-background disabled:opacity-60"
      >
        {isMoving ? "Moving…" : "Move to my profile"}
      </button>
    </section>
  );
}
