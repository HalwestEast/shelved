import type { NextRequest } from "next/server";
import { parseBookIds } from "@/lib/book-ids";
import { getDefaultCovers } from "@/lib/books";
import { CACHE } from "@/lib/cache-headers";

/** The default covers of many books at once, by their Hardcover id. */
export async function GET(request: NextRequest) {
  const ids = parseBookIds(request.nextUrl.searchParams, 40);
  if (!ids) return Response.json({ error: "Invalid ids" }, { status: 400 });

  try {
    return Response.json(await getDefaultCovers(ids), {
      headers: { "Cache-Control": CACHE.book },
    });
  } catch (error) {
    console.error("Covers failed:", error);
    return Response.json({ error: "Lookup failed" }, { status: 502 });
  }
}
