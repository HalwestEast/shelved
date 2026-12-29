"use client";

import { useEffect } from "react";
import { setKnownUser, type KnownUser } from "@/lib/known-user";

/** Goes on pages where the server has just checked who is logged in. */
export function RememberUser({ username, isAdmin }: KnownUser) {
  useEffect(() => setKnownUser({ username, isAdmin }), [username, isAdmin]);
  return null;
}

/** Goes on the login page, where people end up when their session is over. */
export function ForgetUser() {
  useEffect(() => setKnownUser(null), []);
  return null;
}
