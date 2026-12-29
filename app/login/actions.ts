"use server";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { makeProfile } from "@/lib/profiles";

/** What went wrong, and what was typed, so the form can show it again. */
export type LoginState = { message: string; name: string; email: string };

const MESSAGES: Record<string, string> = {
  invalid_credentials: "Wrong email or password.",
  user_already_exists: "This email already has an account. Log in instead.",
  weak_password: "Use a password of at least 8 characters.",
  over_request_rate_limit: "Too many tries. Please wait a minute.",
};

function readForm(data: FormData) {
  const read = (field: string) => String(data.get(field) ?? "");
  return {
    name: read("name").trim(),
    email: read("email").trim(),
    password: read("password"),
  };
}

function explain(code: string | undefined, reason: string | undefined) {
  const message = MESSAGES[code ?? ""];
  if (message) return message;
  // Visitors can't do anything about these, so the reason goes to the log of the
  // server. "Invalid origin" means that the address of this site isn't one of
  // Neon's trusted domains yet: neon neon-auth domain add https://example.com
  console.error("Neon Auth refused a login or a new account:", code, reason);
  return "That didn’t work. Please try again.";
}

/** Runs on the server when someone sends the login form. */
export async function logIn(
  _previous: LoginState | null,
  data: FormData,
): Promise<LoginState> {
  const { name, email, password } = readForm(data);
  const { error } = await auth.signIn.email({ email, password });
  if (error) {
    return { message: explain(error.code, error.message), name, email };
  }
  redirect("/lists/new");
}

/** Makes an account and logs in to it. */
export async function signUp(
  _previous: LoginState | null,
  data: FormData,
): Promise<LoginState> {
  const { name, email, password } = readForm(data);
  // The browser checks this too, but anyone can send a form without it.
  if (!name) return { message: "Enter your name.", name, email };

  const { data: account, error } = await auth.signUp.email({
    name,
    email,
    password,
  });
  if (error) {
    // The SDK gives a taken email the same code as other invalid answers.
    const isTaken = /already exists/i.test(error.message ?? "");
    const code = isTaken ? "user_already_exists" : error.code;
    return { message: explain(code, error.message), name, email };
  }
  await makeProfile({ id: account.user.id, name, isAdmin: false });
  redirect("/lists/new");
}

export async function logOut() {
  await auth.signOut();
  redirect("/");
}
