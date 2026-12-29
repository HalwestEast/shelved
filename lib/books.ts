import { cacheLife } from "next/cache";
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

async function fetchGoogleVolumes(
  query: string,
  limit: number,
): Promise<GoogleVolume[]> {
  const key = readKey("GOOGLE_BOOKS_API_KEY", process.env.GOOGLE_BOOKS_API_KEY);

  const params = new URLSearchParams({ q: query, maxResults: String(limit) });
  const res = await fetch(
    `https://www.googleapis.com/books/v1/volumes?${params}`,
    { headers: { "X-Goog-Api-Key": key }, signal: AbortSignal.timeout(15000) },
  );
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(`${res.status}: ${body?.error?.message ?? res.statusText}`);
  }

  const data: { items?: GoogleVolume[] } = await res.json();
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

export async function searchOpenLibrary(query: string): Promise<Book[]> {
  const params = new URLSearchParams({
    q: query,
    limit: String(LIMIT),
    fields: "key,title,author_name,first_publish_year,cover_i",
  });
  const res = await fetch(`https://openlibrary.org/search.json?${params}`, {
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`${res.status}: ${res.statusText}`);

  const data: { docs: OpenLibraryDoc[] } = await res.json();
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
  description?: string | null;
  image?: { url?: string | null } | null;
};

type HardcoverResponse = {
  data?: {
    search?: {
      error?: string | null;
      results?: { hits?: { document: HardcoverDoc }[] };
    };
    books_by_pk?: { description?: string | null } | null;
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

const HARDCOVER_DESCRIPTION = `
  query BookDescription($id: Int!) {
    books_by_pk(id: $id) {
      description
    }
  }
`;

const HARDCOVER_DESCRIPTIONS = `
  query BookDescriptions($ids: [Int!]!) {
    books(where: { id: { _in: $ids } }) {
      id
      description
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

/** The descriptions on Hardcover, by book id. Books without one are left out. */
export async function getDescriptions(
  ids: number[],
): Promise<Record<string, string>> {
  "use cache: remote";
  cacheLife("weeks");

  const data = await queryHardcover(HARDCOVER_DESCRIPTIONS, { ids });
  const descriptions: Record<string, string> = {};
  for (const { id, description } of data?.books ?? []) {
    if (description?.trim()) descriptions[id] = description.trim();
  }
  return descriptions;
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

export type Description = {
  description: string;
  source: SearchResult["source"];
};

// Looks for a missing description. Books in lists are saved without one, so ask
// Hardcover first, and Google Books if it has none.
export async function findDescription(book: {
  title: string;
  author?: string;
  isbn?: string;
  hardcoverId?: number;
}): Promise<Description | null> {
  "use cache: remote";
  cacheLife("weeks");

  let failure: unknown;
  if (book.hardcoverId) {
    try {
      const data = await queryHardcover(HARDCOVER_DESCRIPTION, {
        id: book.hardcoverId,
      });
      const description = data?.books_by_pk?.description?.trim();
      if (description) return { description, source: "Hardcover" };
    } catch (error) {
      console.error("Hardcover description failed:", error);
      failure = error;
    }
  }
  const description = await findGoogleDescription(book);
  if (description) return { description, source: "Google Books" };
  // Hardcover may still have one, so don't keep "nothing" as the answer.
  if (failure) throw failure;
  return null;
}

// An ISBN identifies one exact book, so it goes first. A title search can return
// different books, so it also needs an author and an exact title match: no
// description is better than the wrong one.
async function findGoogleDescription(book: {
  title: string;
  author?: string;
  isbn?: string;
}): Promise<string | undefined> {
  if (book.isbn) {
    const volumes = await fetchGoogleVolumes(`isbn:${book.isbn}`, 1);
    const description = volumes[0]?.volumeInfo.description;
    if (description) return description;
  }
  if (!book.author) return undefined;

  const clean = (text: string) => text.replaceAll('"', " ");
  const volumes = await fetchGoogleVolumes(
    `intitle:"${clean(book.title)}" inauthor:"${clean(book.author)}"`,
    10,
  );
  const title = normalizeTitle(book.title);
  const match = volumes.find(
    ({ volumeInfo }) =>
      volumeInfo.description &&
      normalizeTitle(volumeInfo.title ?? "") === title,
  );
  return match?.volumeInfo.description;
}
