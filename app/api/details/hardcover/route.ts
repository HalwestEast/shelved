import type { NextRequest } from "next/server";
import { parseBookIds } from "@/lib/book-ids";
import { getHardcoverDetails } from "@/lib/books";
import { CACHE } from "@/lib/cache-headers";

/** What Hardcover knows about many books at once, by their Hardcover id. */
export async function GET(request: NextRequest) {
  const ids = parseBookIds(request.nextUrl.searchParams, 100);
  if (!ids) return Response.json({ error: "Invalid ids" }, { status: 400 });

  try {
    return Response.json(await getHardcoverDetails(ids), {
      headers: { "Cache-Control": CACHE.book },
    });
  } catch (error) {
    console.error("Hardcover details failed:", error);
    return Response.json({ error: "Lookup failed" }, { status: 502 });
  }
}
