import { useSyncExternalStore } from "react";

// Lists used to be kept in the browser, before there were accounts. This finds
// the ones that are still there, so their owner can move them to an account.

const STORAGE_KEY = "shelved:lists";
// Moved lists are kept here, in case someone wants one back.
const MOVED_KEY = "shelved:moved-lists";
const listeners = new Set<() => void>();

function read(key: string): unknown[] {
  try {
    const lists: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(lists) ? lists : [];
  } catch {
    return []; // Storage is blocked, or it holds something else.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // changes in another tab
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** How many lists are only in this browser. */
export function useBrowserListCount() {
  return useSyncExternalStore(
    subscribe,
    () => read(STORAGE_KEY).length,
    () => 0,
  );
}

/**
 * Gives every list to `move`, oldest first, and stops at the first one that
 * fails. A list leaves this browser only after it has been moved.
 */
export async function moveBrowserLists(
  move: (list: unknown) => Promise<boolean>,
) {
  for (const list of read(STORAGE_KEY).reverse()) {
    if (!(await move(list))) return false;
    const rest = read(STORAGE_KEY).slice(0, -1);
    localStorage.setItem(MOVED_KEY, JSON.stringify([list, ...read(MOVED_KEY)]));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rest));
    listeners.forEach((listener) => listener());
  }
  return true;
}
