"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getUser, requireUser } from "@/lib/auth";
import { parseListDraft } from "@/lib/list-draft";
import {
  createList,
  deleteList,
  setPublished,
  updateList,
} from "@/lib/list-store";
import type { ListDraft } from "@/lib/lists";
import { getOwnProfile } from "@/lib/profiles";

// The browser can call these with anything, so each one checks who is asking
// and what they send.

type Saved = { id: string } | { error: string };

/** Saves a new list, or the changes to the list with this id. */
export async function saveList(draft: ListDraft, id?: string): Promise<Saved> {
  const user = await getUser();
  if (!user) {
    return { error: "You are logged out. Log in in another tab, then save." };
  }
  const list = parseListDraft(draft);
  if (!list) return { error: "Give the list a name, and at most 500 books." };

  if (id === undefined) {
    await getOwnProfile(user); // A list needs a profile to be on.
    return { id: await createList(user, list) };
  }
  const isSaved = await updateList(user, String(id), list);
  return isSaved ? { id } : { error: "This list isn’t yours to change." };
}

/** Adds a list from before there were accounts. Returns whether it worked. */
export async function moveList(list: unknown): Promise<boolean> {
  const user = await getUser();
  const draft = parseListDraft(list);
  if (!user || !draft) return false;
  await getOwnProfile(user);
  await createList(user, draft);
  refresh();
  return true;
}

export async function removeList(id: string) {
  await deleteList(await requireUser(), String(id));
  redirect("/profile");
}

/** For admins: puts a list on the lists page, or takes it off again. */
export async function publishList(id: string, publish: boolean) {
  await setPublished(await requireUser(), String(id), publish === true);
  refresh();
}
