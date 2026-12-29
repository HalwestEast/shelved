"use client";

import Link from "next/link";
import { useActionState } from "react";
import { logIn, signUp } from "@/app/login/actions";
import { Field } from "@/components/field";

/** Logs in, or makes an account when `isNew`. */
export function LoginForm({ isNew = false }: { isNew?: boolean }) {
  const [state, action, isPending] = useActionState(
    isNew ? signUp : logIn,
    null,
  );

  return (
    <>
      <form action={action} className="mt-8 space-y-6">
        {isNew && (
          <Field
            label="Name"
            name="name"
            dir="auto"
            maxLength={100}
            autoComplete="name"
            defaultValue={state?.name}
          />
        )}
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state?.email}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          minLength={isNew ? 8 : undefined}
          maxLength={128}
          autoComplete={isNew ? "new-password" : "current-password"}
        />
        <button
          disabled={isPending}
          className="h-10 w-full cursor-pointer rounded-xs bg-foreground px-4 text-sm font-normal text-background disabled:opacity-60"
        >
          {isNew ? "Create account" : "Log in"}
        </button>
      </form>
      <p role="status" className="mt-4 text-sm">
        {state?.message}
      </p>
      <p className="mt-4 text-sm text-muted">
        {isNew ? "Already have an account?" : "New here?"}{" "}
        <Link
          href={isNew ? "/login" : "/signup"}
          className="text-foreground underline decoration-1 underline-offset-4"
        >
          {isNew ? "Log in" : "Create an account"}
        </Link>
      </p>
    </>
  );
}
