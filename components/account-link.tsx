import Link from "next/link";
import { getUser } from "@/lib/auth";

/** "Log in", or "Profile" for someone who is logged in. */
export async function AccountLink() {
  const user = await getUser();
  return (
    <Link
      href={user ? "/profile" : "/login"}
      className="flex h-10 items-center px-2 text-xs tracking-widest text-muted uppercase transition-colors hover:text-foreground"
    >
      {user ? "Profile" : "Log in"}
    </Link>
  );
}
