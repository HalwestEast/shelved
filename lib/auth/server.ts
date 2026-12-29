import { createNeonAuth } from "@neon/auth/next/server";

// Neon Auth keeps the accounts and sessions in the project's database. To ask
// who is logged in, use getUser in lib/auth.ts instead of this.
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
});
