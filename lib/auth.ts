import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// Everything that needs to know who is logged in asks this file.

export type User = { id: string; name: string };

/** The person who is logged in, or null. */
export async function getUser(): Promise<User | null> {
  // TODO: login isn't set up yet, so nobody is logged in. Read the session
  // cookie here, check that it is real, and return the person it belongs to.
  // A cookie alone proves nothing: anyone can make one in their browser.
  await cookies();
  return null;
}

/** For pages that need an account: sends everyone else to the login page. */
export async function requireUser(): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}
