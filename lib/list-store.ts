import "server-only";
import { randomBytes } from "node:crypto";
import { cacheLife, cacheTag, updateTag } from "next/cache";
import type { User } from "@/lib/auth";
import { TAGS } from "@/lib/cache-tags";
import { sql } from "@/lib/db";
import { readListId } from "@/lib/list-link";
import {
  SUMMARY_COVERS,
  type BookList,
  type ListDraft,
  type ListSummary,
} from "@/lib/lists";

// Every question about lists for the database. The ones that change a list take
// the person who asks, and only touch lists that this person may change.
//
// The answers stay in a cache that all copies of the server share, so most
// visits never reach the database. Every function that changes something also
// clears what was kept about it.

/** The list at this address, for anyone who has the link, or null. The address
    is the part after "/lists/": see lib/list-link.ts. */
export async function getList(address: string) {
  const id = readListId(address);
  return id ? readList(id) : null;
}

async function readList(id: string) {
  "use cache: remote";
  cacheTag(TAGS.list(id));

  const [row] = await sql`
    select l.*, u.name as owner_name, p.username
    from lists l
    left join neon_auth."user" u on u.id = l.owner_id
    left join profiles p on p.user_id = l.owner_id
    where l.id = ${id}`;
  if (!row) {
    cacheLife("minutes");
    return null;
  }
  cacheLife("days");
  if (row.owner_id) cacheTag(TAGS.user(row.owner_id)); // It shows their name.

  const list: BookList = {
    id: row.id,
    name: row.name,
    description: row.description,
    ranked: row.ranked,
    books: row.books,
    onProfile: row.on_profile,
    published: row.published_at !== null,
    owner: row.username && { username: row.username, name: row.owner_name },
    source: toSource(row),
    updatedAt: row.updated_at.toISOString(),
  };
  return { list, ownerId: row.owner_id as string | null };
}

// Everything a ListSummary needs. The books themselves stay in the database.
const SUMMARY = sql`
  id, name, description, on_profile, published_at, source_name, source_url,
  jsonb_array_length(books) as book_count,
  (
    select coalesce(jsonb_agg(book -> 'cover' order by position), '[]')
    from jsonb_array_elements(books) with ordinality as b (book, position)
    where position <= ${SUMMARY_COVERS}
  ) as covers`;

/** The lists page: only what an admin has published. */
export async function getPublishedLists() {
  "use cache: remote";
  cacheTag(TAGS.publishedLists);
  // `npm run db:setup` also adds lists, and can't clear this cache. An hour
  // later they are there too.
  cacheLife("hours");

  const rows = await sql`
    select ${SUMMARY} from lists
    where published_at is not null
    order by published_at desc
    limit 200`;
  return rows.map(toSummary);
}

/** The lists on someone's profile. Only they see the ones that are hidden. */
export async function getListsBy(ownerId: string, withHidden: boolean) {
  "use cache: remote";
  cacheTag(TAGS.listsBy(ownerId));
  cacheLife("days");

  const rows = await sql`
    select ${SUMMARY} from lists
    where owner_id = ${ownerId} and (on_profile or ${withHidden})
    order by updated_at desc
    limit 500`;
  return rows.map(toSummary);
}

/** Returns the id of the new list. */
export async function createList(user: User, draft: ListDraft) {
  const id = randomBytes(8).toString("hex");
  await sql`
    insert into lists
      (id, owner_id, name, description, ranked, books, on_profile)
    values
      (${id}, ${user.id}, ${draft.name}, ${draft.description}, ${draft.ranked},
       ${JSON.stringify(draft.books)}, ${draft.onProfile})`;
  updateTag(TAGS.listsBy(user.id));
  return id;
}

/** Your own lists. An admin also looks after the ones without an owner. */
export function canEdit(user: User | null, ownerId: string | null) {
  if (!user) return false;
  return ownerId === null ? user.isAdmin : ownerId === user.id;
}

// The same rule as canEdit, for the database to check while it makes a change.
function mayEdit(user: User) {
  return sql`(owner_id = ${user.id} or (owner_id is null and ${user.isAdmin}))`;
}

/** Returns false when there is no such list, or it is someone else's. */
export async function updateList(user: User, id: string, draft: ListDraft) {
  const rows = await sql`
    update lists set
      name = ${draft.name},
      description = ${draft.description},
      ranked = ${draft.ranked},
      books = ${JSON.stringify(draft.books)},
      on_profile = ${draft.onProfile},
      updated_at = now()
    where id = ${id} and ${mayEdit(user)}
    returning id, owner_id, published_at`;
  return clearCache(rows);
}

/** Returns false when there is no such list, or it is someone else's. */
export async function deleteList(user: User, id: string) {
  const rows = await sql`
    delete from lists where id = ${id} and ${mayEdit(user)}
    returning id, owner_id, published_at`;
  return clearCache(rows);
}

/** Puts an admin's own list on the lists page, or takes it off again. */
export async function setPublished(user: User, id: string, publish: boolean) {
  if (!user.isAdmin) return false;
  const rows = await sql`
    update lists set published_at = case when ${publish} then now() end
    where id = ${id} and owner_id = ${user.id}
    returning id, owner_id`;
  updateTag(TAGS.publishedLists);
  return clearCache(rows);
}

/** Forgets the lists that have just changed. Returns whether there were any. */
function clearCache(rows: Row[]) {
  for (const { id, owner_id: ownerId, published_at: publishedAt } of rows) {
    updateTag(TAGS.list(id));
    if (ownerId) updateTag(TAGS.listsBy(ownerId));
    if (publishedAt) updateTag(TAGS.publishedLists);
  }
  return rows.length > 0;
}

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function toSummary(row: Row): ListSummary {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    onProfile: row.on_profile,
    published: row.published_at !== null,
    source: toSource(row),
    bookCount: row.book_count,
    covers: row.covers,
  };
}

function toSource(row: Row) {
  return row.source_name && row.source_url
    ? { name: row.source_name, url: row.source_url }
    : null;
}
