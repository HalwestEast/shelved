import "server-only";
import { randomBytes } from "node:crypto";
import { cacheLife, cacheTag, updateTag } from "next/cache";
import type { User } from "@/lib/auth";
import { TAGS } from "@/lib/cache-tags";
import { sql } from "@/lib/db";

/** What everyone can see about a person. Never put an email address in here. */
export type Profile = {
  userId: string;
  username: string;
  name: string;
  bio: string;
};

export const USERNAME = /^[a-z0-9_]{3,30}$/;

/** The profile at /u/username, or null. */
export async function getProfile(username: string): Promise<Profile | null> {
  const name = username.toLowerCase();
  // Nobody can have another kind of username, so don't ask the database.
  return USERNAME.test(name) ? readProfile(name) : null;
}

async function readProfile(username: string): Promise<Profile | null> {
  "use cache: remote";
  cacheTag(TAGS.username(username));

  const [row] = await sql`
    select p.user_id, p.username, p.bio, u.name
    from profiles p join neon_auth."user" u on u.id = p.user_id
    where p.username = ${username}`;
  if (!row) {
    cacheLife("minutes"); // Someone new could get this username.
    return null;
  }
  cacheLife("days");
  cacheTag(TAGS.user(row.user_id));
  return toProfile(row);
}

/** Your own profile. The first time, this makes one. */
export async function getOwnProfile({ id, name }: User): Promise<Profile> {
  return readOrMakeProfile(id, suggestUsername(name));
}

/**
 * Makes the profile of a new account. Someone may have had this username before,
 * so this also forgets the kept page that says that nobody has it.
 */
export async function makeProfile(user: User) {
  const { username } = await getOwnProfile(user);
  updateTag(TAGS.username(username));
}

// It is fine to keep this answer although it can add something to the database:
// that only happens when there is no profile yet, so once is enough.
async function readOrMakeProfile(
  userId: string,
  base: string,
): Promise<Profile> {
  "use cache: remote";
  cacheTag(TAGS.user(userId));
  cacheLife("days");

  // The first name may be taken. The others almost never are.
  for (const username of [base, addNumber(base), addNumber(base)]) {
    const [row] = await sql`
      with added as (
        insert into profiles (user_id, username)
        select ${userId}, ${username}
        where not exists (select from profiles where user_id = ${userId})
        on conflict do nothing
        returning user_id, username, bio
      )
      select p.*, u.name from (
        select * from added
        union all
        select user_id, username, bio from profiles where user_id = ${userId}
      ) p join neon_auth."user" u on u.id = p.user_id`;
    if (row) return toProfile(row);
  }
  throw new Error("Could not make a profile");
}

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
  if (rows.length === 0) return false;
  clearProfile(user);
  updateTag(TAGS.username(username));
  return true;
}

/** Forgets every page that shows this person, such as after a new name. */
export function clearProfile({ id }: User) {
  updateTag(TAGS.user(id));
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
