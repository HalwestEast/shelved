"use client";

import { useFormStatus } from "react-dom";
import { logOut } from "@/app/login/actions";
import { setKnownUser } from "@/lib/known-user";

// Both steps are in the action on purpose. After a click before the page has
// started, React runs the action a moment later, but never an `onSubmit`.
async function signOut() {
  setKnownUser(null);
  await logOut();
}

export function SignOutButton() {
  return (
    <form action={signOut}>
      <Button />
    </form>
  );
}

function Button() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="flex h-10 cursor-pointer items-center rounded-xs border border-line px-4 text-sm font-normal text-muted transition-colors hover:border-foreground hover:text-foreground disabled:cursor-default disabled:opacity-40"
    >
      Sign out
    </button>
  );
}
