import Link from "next/link";
import { getUser } from "@/lib/auth";

/**
 * "Profile", only for someone who is logged in. Everyone else gets to the login
 * page by itself when they create a list or open their lists in the menu.
 */
export async function AccountLink() {
  const user = await getUser();
  if (!user) return null;

  return (
    <Link
      href="/profile"
      className="flex h-10 items-center px-2 text-xs tracking-widest text-muted uppercase transition-colors hover:text-foreground"
    >
      Profile
    </Link>
  );
}
