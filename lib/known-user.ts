"use client";

import { useSyncExternalStore } from "react";

// Who used their account in this browser last. Pages that look the same for
// everyone are kept ready in the cache, so they can't say who is looking. The
// browser remembers that here, and adds the links that are only for the owner.
//
// This never gives anyone access: the server checks the session itself on every
// page and in every action behind those links.

export type KnownUser = { username: string; isAdmin: boolean };

const KEY = "shelved:user";
const listeners = new Set<() => void>();

// React compares the answer with the one before, so the same text has to give
// the same object.
let latest: { text: string | null; user: KnownUser | null } = {
  text: null,
  user: null,
};

function read(): KnownUser | null {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
  } catch {
    // Storage is blocked. The links in the menu still work.
  }
  if (text !== latest.text) latest = { text, user: parse(text) };
  return latest.user;
}

function parse(text: string | null): KnownUser | null {
  try {
    const user = JSON.parse(text ?? "null");
    return typeof user?.username === "string"
      ? { username: user.username, isAdmin: user.isAdmin === true }
      : null;
  } catch {
    return null;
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

/** Null on the server, for visitors without an account and after signing out. */
export function useKnownUser() {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function setKnownUser(user: KnownUser | null) {
  try {
    if (user) localStorage.setItem(KEY, JSON.stringify(user));
    else localStorage.removeItem(KEY);
  } catch {
    return; // Storage is blocked.
  }
  listeners.forEach((listener) => listener());
}
