"use client";

import { useActionState } from "react";
import { logIn } from "@/app/login/actions";

export function LoginForm() {
  const [message, action, isPending] = useActionState(logIn, null);

  return (
    <form action={action} className="mt-8">
      <label className="block">
        <span className="mb-2 block text-sm font-normal">Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="block w-full rounded-xs border-b border-line bg-foreground/5 px-3 py-2 outline-none transition-colors focus:border-foreground"
        />
      </label>
      <button
        disabled={isPending}
        className="mt-6 h-10 w-full cursor-pointer rounded-xs bg-foreground px-4 text-sm font-normal text-background disabled:opacity-60"
      >
        Continue
      </button>
      <p role="status" className="mt-4 text-sm text-muted">
        {message}
      </p>
    </form>
  );
}
