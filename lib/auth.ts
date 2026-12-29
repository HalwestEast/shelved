import "server-only";
import { createAuthServer, extractNeonAuthCookies } from "@neon/auth/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

// Everything that needs to know who is logged in asks this file.

export type User = {
  id: string;
  name: string;
  /** Admins decide what is on the lists page. */
  isAdmin: boolean;
};

// Neon Auth sometimes answers with new cookies, such as when a session has
// ended. A page can't change cookies while it renders: Next.js would show an
// error instead of the page. So this one only reads, and proxy.ts renews them.
const sessions = createAuthServer({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookieSecret: process.env.NEON_AUTH_COOKIE_SECRET!,
  context: async () => {
    const request = await headers();
    return {
      getCookies: () => extractNeonAuthCookies(request),
      setCookie: () => {},
      getHeader: (name) => request.get(name),
      getOrigin: () => request.get("origin") ?? "",
      getFramework: () => "nextjs",
    };
  },
});

/**
 * The person who is logged in, or null. Neon Auth checks that the session is
 * real. `cache` makes the header and the page share one check per request.
 */
export const getUser = cache(async (): Promise<User | null> => {
  // Wait for a real visit. Next.js also renders pages in advance.
  await connection();
  const { data } = await sessions.getSession();
  if (!data?.user) return null;
  const { id, name, role } = data.user;
  // Someone can have more than one role, with commas in between.
  return { id, name, isAdmin: role?.split(",").includes("admin") ?? false };
});

/** For pages that need an account: sends everyone else to the login page. */
export async function requireUser(): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}
