import type { NextRequest } from "next/server";
import { parseBookIds } from "@/lib/book-ids";
import { getDefaultCovers } from "@/lib/books";

/** The default covers of many books at once, by their Hardcover id. */
export async function GET(request: NextRequest) {
  const ids = parseBookIds(request.nextUrl.searchParams, 40);
  if (!ids) return Response.json({ error: "Invalid ids" }, { status: 400 });

  try {
    // The browser keeps the answer for a day.
    return Response.json(await getDefaultCovers(ids), {
      headers: { "Cache-Control": "private, max-age=86400" },
    });
  } catch (error) {
    console.error("Covers failed:", error);
    return Response.json({ error: "Lookup failed" }, { status: 502 });
  }
}
