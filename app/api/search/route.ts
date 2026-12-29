import type { NextRequest } from "next/server";
import { searchBooks } from "@/lib/books";
import { CACHE } from "@/lib/cache-headers";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 200);
  if (!query) {
    return Response.json({ error: "q is required" }, { status: 400 });
  }

  try {
    const result = await searchBooks(query);
    return Response.json(result, {
      headers: {
        "Cache-Control": result.isIncomplete ? CACHE.incomplete : CACHE.search,
      },
    });
  } catch (error) {
    console.error("Book search failed:", error);
    return Response.json({ error: "Search failed" }, { status: 502 });
  }
}
