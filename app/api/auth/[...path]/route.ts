import { auth } from "@/lib/auth/server";

/** Passes requests about accounts and sessions on to Neon Auth. */
export const { GET, POST, PUT, PATCH, DELETE } = auth.handler();
