"use client";

import { useFormStatus } from "react-dom";
import { logOut } from "@/app/login/actions";
import { setKnownUser } from "@/lib/known-user";

export function SignOutButton() {
  return (
    <form action={logOut} onSubmit={() => setKnownUser(null)}>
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
