import "server-only";
import { randomBytes } from "node:crypto";
import { cache } from "react";
import type { User } from "@/lib/auth";
import { sql } from "@/lib/db";

/** What everyone can see about a person. Never put an email address in here. */
export type Profile = {
  userId: string;
  username: string;
  name: string;
  bio: string;
};

/** The profile at /u/username, or null. */
export const getProfile = cache(
  async (username: string): Promise<Profile | null> => {
    const [row] = await sql`
      select p.user_id, p.username, p.bio, u.name
      from profiles p join neon_auth."user" u on u.id = p.user_id
      where p.username = ${username.toLowerCase()}`;
    return row ? toProfile(row) : null;
  },
);

/** Your own profile. The first time, this makes one. */
export async function getOwnProfile(user: User): Promise<Profile> {
  const base = suggestUsername(user.name);
  // The first name may be taken. The others almost never are.
  for (const username of [base, addNumber(base), addNumber(base)]) {
    const [row] = await sql`
      with added as (
        insert into profiles (user_id, username)
        select ${user.id}, ${username}
        where not exists (select from profiles where user_id = ${user.id})
        on conflict do nothing
        returning user_id, username, bio
      )
      select p.*, u.name from (
        select * from added
        union all
        select user_id, username, bio from profiles where user_id = ${user.id}
      ) p join neon_auth."user" u on u.id = p.user_id`;
    if (row) return toProfile(row);
  }
  throw new Error("Could not make a profile");
}

export const USERNAME = /^[a-z0-9_]{3,30}$/;

/** Returns false when the username is taken. */
export async function updateProfile(
  user: User,
  { username, bio }: Pick<Profile, "username" | "bio">,
) {
  const rows = await sql`
    update profiles set username = ${username}, bio = ${bio}
    where user_id = ${user.id} and not exists (
      select from profiles
      where username = ${username} and user_id <> ${user.id}
    )
    returning user_id`;
  return rows.length > 0;
}

function toProfile(row: Record<string, string>): Profile {
  const { user_id: userId, username, name, bio } = row;
  return { userId, username, name, bio };
}

// "Zoë Smith" becomes "zoe_smith". Names in other alphabets become "reader".
function suggestUsername(name: string) {
  const username = name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .slice(0, 20)
    .replace(/^_+|_+$/g, "");
  return username.length >= 3 ? username : "reader";
}

function addNumber(username: string) {
  return `${username}_${randomBytes(3).toString("hex")}`;
}
