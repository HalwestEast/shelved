import { cacheLife } from "next/cache";
import {
  addMissing,
  getMissing,
  type BookDetails,
  type DetailName,
  type DetailSource,
  type FoundDetails,
} from "@/lib/book-details";
import { SHARPER_COVERS } from "@/lib/sharper-covers";

export type Book = {
  id: string;
  title: string;
  authors: string[];
  year?: string;
  cover?: string;
  description?: string;
  pages?: number;
  genres: string[];
  isbn?: string;
  url: string;
};

const LIMIT = 12;

// Hardcover and Google allow only so many questions a minute. So the functions
// with "use cache: remote" keep their answers in a cache that all copies of the
// server share. When one of them fails, nothing is kept.

type GoogleVolume = {
  id: string;
  volumeInfo: {
    title?: string;
    authors?: string[];
    publishedDate?: string;
    imageLinks?: { thumbnail?: string };
    description?: string;
    pageCount?: number;
    categories?: string[];
  };
};

type OpenLibraryDoc = {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  description?: string | string[];
  cover_i?: number;
};

// The API's thumbnail is only 128px wide. `fife=w800` asks for up to 800px, and
// removing `edge=curl` drops the fake page curl. `fife` is undocumented, so if
// covers ever break, return the plain thumbnail instead.
function googleCover(thumbnail?: string) {
  if (!thumbnail) return undefined;
  const url = new URL(thumbnail);
  url.protocol = "https:";
  url.searchParams.delete("edge");
  url.searchParams.set("fife", "w800");
  return url.toString();
}

// On your computer the keys are in .env.local. Git leaves that file out, so an
// online copy of the site needs them in the settings of its host. Always write
// the whole `process.env.NAME`: otherwise Next.js can't tell which settings an
// answer depends on, and empties the cache below at every deploy.
function readKey(name: string, key: string | undefined) {
  if (!key) {
    throw new Error(
      `${name} is missing. Add it to .env.local, or online to the environment variables of your host.`,
    );
  }
  return key;
}

async function queryGoogle<Data>(path: string): Promise<Data> {
  const key = readKey("GOOGLE_BOOKS_API_KEY", process.env.GOOGLE_BOOKS_API_KEY);

  const res = await fetch(
    `https://www.googleapis.com/books/v1/volumes${path}`,
    {
      headers: { "X-Goog-Api-Key": key },
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(`${res.status}: ${body?.error?.message ?? res.statusText}`);
  }
  return res.json();
}

async function fetchGoogleVolumes(
  query: string,
  limit: number,
): Promise<GoogleVolume[]> {
  const params = new URLSearchParams({ q: query, maxResults: String(limit) });
  const data = await queryGoogle<{ items?: GoogleVolume[] }>(`?${params}`);
  return data.items ?? [];
}

export async function searchGoogleBooks(query: string): Promise<Book[]> {
  "use cache: remote";
  cacheLife("days");

  const volumes = await fetchGoogleVolumes(query, LIMIT);
  return volumes.map(({ id, volumeInfo }) => ({
    id,
    title: volumeInfo.title ?? "Untitled",
    authors: volumeInfo.authors ?? [],
    year: volumeInfo.publishedDate?.slice(0, 4),
    cover: googleCover(volumeInfo.imageLinks?.thumbnail),
    description: volumeInfo.description,
    pages: volumeInfo.pageCount,
    genres: volumeInfo.categories ?? [],
    url: `https://books.google.com/books?id=${id}`,
  }));
}

async function queryOpenLibrary<Data>(path: string): Promise<Data> {
  const res = await fetch(`https://openlibrary.org${path}`, {
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`${res.status}: ${res.statusText}`);
  return res.json();
}

export async function searchOpenLibrary(query: string): Promise<Book[]> {
  const params = new URLSearchParams({
    q: query,
    limit: String(LIMIT),
    fields: "key,title,author_name,first_publish_year,cover_i",
  });
  const data = await queryOpenLibrary<{ docs: OpenLibraryDoc[] }>(
    `/search.json?${params}`,
  );
  return data.docs.map((doc) => ({
    id: doc.key,
    title: doc.title,
    authors: doc.author_name ?? [],
    year: doc.first_publish_year?.toString(),
    cover: doc.cover_i
      ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
      : undefined,
    genres: [],
    url: `https://openlibrary.org${doc.key}`,
  }));
}

type HardcoverDoc = {
  id: string | number;
  title: string;
  slug?: string;
  author_names?: string[];
  release_year?: number;
  image?: { url?: string };
  description?: string;
  pages?: number;
  genres?: string[];
  isbns?: string[];
};

type HardcoverBook = {
  id: number;
  image?: { url?: string | null } | null;
  description?: string | null;
  pages?: number | null;
  release_year?: number | null;
  /** The genres. Empty, or an object, when there are none. */
  cached_tags?: { tag: string }[] | object | null;
  editions?: { pages?: number | null; isbn_13?: string | null }[];
};

type HardcoverResponse = {
  data?: {
    search?: {
      error?: string | null;
      results?: { hits?: { document: HardcoverDoc }[] };
    };
    books?: HardcoverBook[];
  };
  errors?: { message: string }[];
  error?: string;
  error_description?: string;
};

const HARDCOVER_SEARCH = `
  query SearchBooks($query: String!, $limit: Int!) {
    search(query: $query, query_type: "Book", per_page: $limit, page: 1) {
      error
      results
    }
  }
`;

// Many books only have a number of pages at their editions, so this also asks for
// the edition that most people read.
const HARDCOVER_DETAILS = `
  query BookDetails($ids: [Int!]!) {
    books(where: { id: { _in: $ids } }) {
      id
      description
      pages
      release_year
      cached_tags(path: "$.Genre")
      editions(
        where: { pages: { _gt: 0 } }
        order_by: { users_count: desc }
        limit: 1
      ) {
        pages
        isbn_13
      }
    }
  }
`;

const HARDCOVER_COVERS = `
  query BookCovers($ids: [Int!]!) {
    books(where: { id: { _in: $ids } }) {
      id
      image { url }
    }
  }
`;

async function queryHardcover(
  query: string,
  variables: Record<string, string | number | number[]>,
): Promise<HardcoverResponse["data"]> {
  // Hardcover's site may show the token with "Bearer " in front; accept both.
  const token = readKey(
    "HARDCOVER_API_TOKEN",
    process.env.HARDCOVER_API_TOKEN,
  ).replace(/^Bearer\s+/i, "");

  const res = await fetch("https://api.hardcover.app/v1/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(15000),
  });

  const body: HardcoverResponse | null = await res.json().catch(() => null);
  // GraphQL can report errors even when the HTTP status is 200.
  const message =
    body?.errors?.[0]?.message ??
    body?.data?.search?.error ??
    body?.error_description ??
    body?.error;
  if (!res.ok || message) {
    throw new Error(`${res.status}: ${message ?? res.statusText}`);
  }
  return body?.data;
}

export async function searchHardcover(query: string): Promise<Book[]> {
  "use cache: remote";
  cacheLife("days");

  const data = await queryHardcover(HARDCOVER_SEARCH, { query, limit: LIMIT });
  return (data?.search?.results?.hits ?? []).map(({ document }) => ({
    id: String(document.id),
    title: document.title,
    // Someone with two roles, such as editor and writer, is in here twice.
    authors: [...new Set(document.author_names ?? [])],
    year: document.release_year?.toString(),
    cover: document.image?.url || undefined,
    description: document.description?.trim() || undefined,
    isbn: document.isbns?.find((isbn) => /^\d{13}$/.test(isbn)),
    pages: document.pages,
    genres: document.genres ?? [],
    url: document.slug
      ? `https://hardcover.app/books/${document.slug}`
      : "https://hardcover.app",
  }));
}

export type SearchResult = {
  source: "Hardcover" | "Google Books";
  books: Book[];
  /** Why Hardcover was skipped, when Google Books was used instead. */
  fallbackReason?: string;
  /** Whether Hardcover failed. Then the next search could find more. */
  isIncomplete?: boolean;
};

// Hardcover is the default. Google Books is used only if Hardcover fails or
// finds nothing.
export async function searchBooks(query: string): Promise<SearchResult> {
  let fallbackReason = "no results";
  let isIncomplete = false;
  try {
    const books = await searchHardcover(query);
    if (books.length > 0) return { source: "Hardcover", books };
  } catch (error) {
    fallbackReason = error instanceof Error ? error.message : "request failed";
    isIncomplete = true;
    console.error("Hardcover search failed:", fallbackReason);
  }
  return {
    source: "Google Books",
    books: await searchGoogleBooks(query),
    fallbackReason,
    isIncomplete,
  };
}

// Ignores case, accents, spaces and punctuation when comparing titles.
function normalizeTitle(title: string) {
  return title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function isSameTitle(a: string | undefined, b: string) {
  return normalizeTitle(a ?? "") === normalizeTitle(b);
}

/** The default covers on Hardcover, by book id. */
export async function getDefaultCovers(
  ids: number[],
): Promise<Record<string, string>> {
  "use cache: remote";
  cacheLife("weeks");

  const data = await queryHardcover(HARDCOVER_COVERS, { ids });
  const covers: Record<string, string> = {};
  for (const { id, image } of data?.books ?? []) {
    const cover = SHARPER_COVERS[id] ?? image?.url;
    if (cover) covers[id] = cover;
  }
  return covers;
}

/** With the ISBN of one edition, to find the book in other places. */
export type HardcoverDetails = BookDetails & { isbn?: string };

async function fetchHardcoverDetails(
  ids: number[],
): Promise<Record<string, HardcoverDetails>> {
  const data = await queryHardcover(HARDCOVER_DETAILS, { ids });
  return Object.fromEntries(
    (data?.books ?? []).map((book) => {
      const edition = book.editions?.[0];
      const tags = Array.isArray(book.cached_tags) ? book.cached_tags : [];
      return [
        book.id,
        {
          year: book.release_year?.toString(),
          pages: book.pages || edition?.pages || undefined,
          description: book.description?.trim() || undefined,
          genres: cleanGenres(tags.map(({ tag }) => tag)),
          isbn: edition?.isbn_13 || undefined,
        },
      ];
    }),
  );
}

/** What Hardcover knows about these books, by book id. */
export async function getHardcoverDetails(
  ids: number[],
): Promise<Record<string, HardcoverDetails>> {
  "use cache: remote";
  cacheLife("weeks");

  return fetchHardcoverDetails(ids);
}

type BookToFind = {
  /** Which details to look for. */
  need: DetailName[];
  title: string;
  author?: string;
  /** Of any edition. */
  isbn?: string;
  hardcoverId?: number;
  googleId?: string;
};

/**
 * Looks for details of a book: first on Hardcover, then on Google Books, and at
 * last on Open Library. Each one only fills in what the others didn't know.
 */
export async function findDetails(book: BookToFind): Promise<FoundDetails> {
  "use cache: remote";

  const failed: DetailSource[] = [];
  const ask = <Answer>(source: DetailSource, answer: Promise<Answer>) =>
    answer.catch((error) => {
      console.error(`${source} details failed:`, error);
      failed.push(source);
      return undefined;
    });

  const { need, hardcoverId: id } = book;
  const hardcover = id
    ? (await ask("Hardcover", fetchHardcoverDetails([id])))?.[id]
    : undefined;
  let found: FoundDetails = { details: {}, sources: {} };
  found = addMissing(found, hardcover ?? {}, "Hardcover");

  // Google gives the year of an edition, which can be a century after the book
  // came out. So its year is only for when nobody else knows one.
  let googleYear: string | undefined;
  const isbn = book.isbn ?? hardcover?.isbn;
  for (const search of getGoogleSearches({ ...book, isbn })) {
    if (getMissing(found.details, need).length === 0) break;
    const { year, ...details } = (await ask("Google Books", search())) ?? {};
    googleYear ??= year;
    found = addMissing(found, details, "Google Books");
  }

  // The subjects on Open Library are too messy to show as genres.
  if (getMissing(found.details, need).some((name) => name !== "genres")) {
    const openLibrary = await ask("Open Library", findOnOpenLibrary(book));
    found = addMissing(found, openLibrary ?? {}, "Open Library");
  }
  found = addMissing(found, { year: googleYear }, "Google Books");

  // Don't keep an answer for long if a source failed that may know the rest.
  if (failed.length > 0 && getMissing(found.details, need).length > 0) {
    cacheLife("minutes");
    return { ...found, isIncomplete: true };
  }
  cacheLife("weeks");
  return found;
}

// The ways to find a book on Google, best first. A title search can return other
// books, so it also needs an author and an exact title match: no details are
// better than the wrong ones. An ISBN always belongs to the right book, but goes
// last, because it can be the one of a translation.
function getGoogleSearches({
  title,
  author,
  isbn,
  googleId,
}: BookToFind): (() => Promise<BookDetails>)[] {
  const byId = async (id: string) => {
    const { year, pages, genres } = toDetails([
      await queryGoogle<GoogleVolume>(`/${id}`),
    ]);
    // The description is HTML here. The search below has it as plain text.
    return { year, pages, genres };
  };
  const byIsbn = async (value: string) =>
    toDetails(await fetchGoogleVolumes(`isbn:${value}`, 1));
  const byTitle = async (writer: string) => {
    const clean = (text: string) => text.replaceAll('"', " ");
    const volumes = await fetchGoogleVolumes(
      `intitle:"${clean(title)}" inauthor:"${clean(writer)}"`,
      10,
    );
    return toDetails(
      volumes.filter(({ volumeInfo }) => isSameTitle(volumeInfo.title, title)),
    );
  };

  return [
    ...(googleId ? [() => byId(googleId)] : []),
    ...(author ? [() => byTitle(author)] : []),
    ...(isbn ? [() => byIsbn(isbn)] : []),
  ];
}

/** Takes each detail from the first volume that has it. */
function toDetails(volumes: GoogleVolume[]): BookDetails {
  let found: FoundDetails = { details: {}, sources: {} };
  for (const { volumeInfo } of volumes) {
    const details = {
      year: volumeInfo.publishedDate?.match(/^\d{4}/)?.[0],
      pages: volumeInfo.pageCount,
      description: volumeInfo.description?.trim(),
      // The rest of "Fiction / Literary / General" is too detailed.
      genres: cleanGenres(
        (volumeInfo.categories ?? []).map((name) => name.split(" / ")[0]),
      ),
    };
    found = addMissing(found, details, "Google Books");
  }
  return found.details;
}

async function findOnOpenLibrary({
  title,
  author,
}: BookToFind): Promise<BookDetails> {
  if (!author) return {};

  const params = new URLSearchParams({
    title,
    author,
    limit: "10",
    // Without the key, asking for descriptions gives an error.
    fields: "key,title,first_publish_year,number_of_pages_median,description",
  });
  const { docs } = await queryOpenLibrary<{ docs: OpenLibraryDoc[] }>(
    `/search.json?${params}`,
  );
  let found: FoundDetails = { details: {}, sources: {} };
  for (const doc of docs.filter((doc) => isSameTitle(doc.title, title))) {
    const details = {
      year: doc.first_publish_year?.toString(),
      pages: doc.number_of_pages_median,
      description: cleanOpenLibraryText(
        [doc.description ?? ""].flat()[0] ?? "",
      ),
    };
    found = addMissing(found, details, "Open Library");
  }
  return found.details;
}

// Descriptions there can end with a line and links to other books, and have
// links in Markdown to where the text comes from.
function cleanOpenLibraryText(text: string) {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*-{3,}/)[0]
    .replace(/^\s*\[\d+\]:.*$/gm, "")
    .replace(/\(?\[source\](\[\d+\]|\([^)]*\))\)?/gi, "")
    .replace(/\[([^\]]+)\](\[\d+\]|\([^)]*\))/g, "$1")
    .trim();
}

const MAX_GENRES = 3;

// Turns "Fantasy; Fiction" into two genres, and leaves out doubles.
function cleanGenres(names: string[]) {
  const genres = new Map<string, string>();
  for (const part of names.flatMap((name) => name.split(";"))) {
    const genre = part.replace(/\.$/, "").trim();
    const key = genre.toLowerCase();
    if (genre && !genres.has(key)) genres.set(key, genre);
  }
  return [...genres.values()].slice(0, MAX_GENRES);
}
