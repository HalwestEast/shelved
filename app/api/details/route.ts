import type { NextRequest } from "next/server";
import { DETAILS } from "@/lib/book-details";
import { findDetails } from "@/lib/books";
import { CACHE } from "@/lib/cache-headers";

/**
 * The details in `need` of one book, from every source that knows them. Without
 * a `hardcoverId`, it doesn't ask Hardcover.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const title = params.get("title")?.slice(0, 300);
  if (!title) {
    return Response.json({ error: "title is required" }, { status: 400 });
  }

  const names = params.get("need")?.split(",");
  const need = DETAILS.filter((name) => !names || names.includes(name));

  try {
    const found = await findDetails({
      need,
      title,
      author: params.get("author")?.slice(0, 200) || undefined,
      isbn: params.get("isbn")?.match(/^\d{13}$/)?.[0],
      hardcoverId:
        Number(params.get("hardcoverId")?.match(/^\d{1,9}$/)?.[0]) || undefined,
      googleId: params.get("googleId")?.match(/^[\w-]{1,40}$/)?.[0],
    });
    return Response.json(found, {
      headers: {
        "Cache-Control": found.isIncomplete ? CACHE.incomplete : CACHE.book,
      },
    });
  } catch (error) {
    console.error("Details lookup failed:", error);
    return Response.json({ error: "Lookup failed" }, { status: 502 });
  }
}
