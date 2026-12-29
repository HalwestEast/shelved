// Brings the database up to date: npm run db:setup
//
// 1. Runs the files in db/migrations that this database hasn't had yet. Never
//    change a file that has already run. Add a new one with the next number.
// 2. Adds the lists in db/published-lists.json to the lists page. A list that
//    is already there stays as it is.
//
// It is safe to run this more than once.
import { readdir, readFile } from "node:fs/promises";
import { Client } from "@neondatabase/serverless";

// Changing tables needs the direct address, not the one for many visitors.
const address = process.env.DATABASE_URL_UNPOOLED;
if (!address) throw new Error("DATABASE_URL_UNPOOLED is missing in .env.local");

const folder = new URL("./migrations/", import.meta.url);
const client = new Client(address);
await client.connect();

/** Runs everything or, if something fails, nothing. */
async function together(work) {
  await client.query("begin");
  try {
    await work();
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
}

try {
  await client.query(
    "create table if not exists migrations (name text primary key, ran_at timestamptz not null default now())",
  );
  const { rows } = await client.query("select name from migrations");
  const done = new Set(rows.map(({ name }) => name));

  for (const name of (await readdir(folder)).sort()) {
    if (!name.endsWith(".sql") || done.has(name)) continue;
    await together(async () => {
      await client.query(await readFile(new URL(name, folder), "utf8"));
      await client.query("insert into migrations (name) values ($1)", [name]);
    });
    console.log(`Ran ${name}`);
  }

  const file = new URL("./published-lists.json", import.meta.url);
  const lists = JSON.parse(await readFile(file, "utf8"));
  await together(async () => {
    for (const [index, list] of lists.entries()) {
      const { rowCount } = await client.query(
        // The first list in the file is the newest, so it is shown first.
        `insert into lists (id, name, description, ranked, books, source_name, source_url, published_at)
         values ($1, $2, $3, $4, $5, $6, $7, now() - make_interval(secs => $8))
         on conflict (id) do nothing`,
        [
          list.id,
          list.name,
          list.description,
          list.ranked,
          JSON.stringify(list.books),
          list.sourceName,
          list.sourceUrl,
          index,
        ],
      );
      console.log(rowCount ? `Added "${list.name}"` : `Kept "${list.name}"`);
    }
  });
} finally {
  await client.end();
}
