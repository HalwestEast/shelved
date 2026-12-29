import { auth } from "@/lib/auth/server";

// Runs before the pages below. It sends people without an account to the login
// page, and renews the cookies of everyone else. The pages still check the
// session themselves: this is not the lock on the door.
export default auth.middleware({ loginUrl: "/login" });

export const config = {
  matcher: ["/lists/new", "/lists/:id/edit", "/profile/:path*"],
};
