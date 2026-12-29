"use client";

import { useId, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { Modal } from "@/components/modal";

type Shared = {
  title: string;
  /** The address on this site, such as "/lists/3b6d19f8e2a5704c". */
  path: string;
  /** The picture that chat apps show with the link. */
  card: string;
};

export function ShareButton(shared: Shared) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        className="flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xs bg-foreground px-4 text-sm font-normal text-background"
      >
        <Icon name="share" />
        Share
      </button>
      {isOpen && <ShareDialog {...shared} onClose={() => setIsOpen(false)} />}
    </>
  );
}

const BUTTON =
  "flex h-10 cursor-pointer items-center rounded-xs border border-line px-4 text-sm font-normal transition-colors hover:border-foreground";

// This only opens after a click, so it is never drawn on the server and can ask
// the browser what it is able to do.
function ShareDialog({
  title,
  path,
  card,
  onClose,
}: Shared & { onClose: () => void }) {
  const titleId = useId();
  const linkRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  const link = new URL(path, window.location.origin).href;

  async function copy() {
    linkRef.current?.select();
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Copied");
    } catch {
      // Not allowed, such as on a page without https. The link is selected.
      setMessage("Press Ctrl+C or ⌘C to copy the link.");
    }
  }

  async function shareWithApp() {
    try {
      await navigator.share({ title, url: link });
    } catch {
      // Closing the menu of the phone also ends up here. That is fine.
    }
  }

  return (
    <Modal labelledBy={titleId} onClose={onClose}>
      <h2 id={titleId} className="text-2xl font-light tracking-tight">
        Share
      </h2>

      {/* The grey behind the picture is only there until it has loaded. */}
      <div className="relative mt-5 aspect-1200/630 overflow-hidden rounded-sm">
        <div className="absolute inset-0 animate-pulse bg-foreground/5 motion-reduce:animate-none" />
        {/* eslint-disable-next-line @next/next/no-img-element -- It already has the right size. */}
        <img
          src={card}
          alt={`Preview: ${title}`}
          width={1200}
          height={630}
          className="absolute inset-0 size-full"
        />
      </div>

      <div className="mt-5 flex">
        <input
          ref={linkRef}
          readOnly
          value={link}
          aria-label="Link"
          onFocus={(event) => event.target.select()}
          className="h-10 min-w-0 flex-1 rounded-s-xs border-b border-line bg-foreground/5 px-3 text-sm outline-none focus:border-foreground"
        />
        <button
          type="button"
          onClick={copy}
          className="h-10 cursor-pointer rounded-e-xs bg-foreground px-4 text-sm font-normal text-background"
        >
          Copy link
        </button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm text-muted">
        {message}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {"share" in navigator && (
          <button type="button" onClick={shareWithApp} className={BUTTON}>
            Send with an app
          </button>
        )}
        <a href={card} download="shelved.jpg" className={BUTTON}>
          Save picture
        </a>
      </div>
    </Modal>
  );
}
