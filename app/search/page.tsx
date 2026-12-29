import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BookItem } from "@/components/book-item";
import { BookGridSkeleton } from "@/components/skeletons";
import { searchBooks, type SearchResult } from "@/lib/books";

// Nothing links here for now.
export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <main>
      <Suspense
        fallback={
          <div className="page-width pt-10 pb-16">
            <BookGridSkeleton />
          </div>
        }
      >
        <Search searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Search({
  searchParams,
}: Pick<PageProps<"/search">, "searchParams">) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";

  if (!query) redirect("/");

  return (
    <div className="page-width pt-10 pb-16">
      <h1 className="sr-only">Books</h1>
      <Suspense key={query} fallback={<BookGridSkeleton />}>
        <BookGrid query={query} />
      </Suspense>
    </div>
  );
}

async function BookGrid({ query }: { query: string }) {
  // Wait for a real request, so a cancelled prerender isn't caught below and
  // mistaken for a failed search.
  await connection();

  let result: SearchResult;
  try {
    result = await searchBooks(query);
  } catch (error) {
    return (
      <p role="alert">
        Error: {error instanceof Error ? error.message : "Request failed"}
      </p>
    );
  }

  const { source, books, fallbackReason } = result;

  return (
    <section>
      <p className="border-b border-line pb-2 text-sm text-muted">
        Source: {source}
        {fallbackReason && ` (Hardcover: ${fallbackReason})`}
      </p>
      {books.length === 0 && <p className="mt-4">No results.</p>}
      <ul className="mt-6 grid grid-cols-2 gap-8 md:grid-cols-4">
        {books.map((book) => (
          <BookItem key={book.id} book={book} source={source} />
        ))}
      </ul>
    </section>
  );
}
