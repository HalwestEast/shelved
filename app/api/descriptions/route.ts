import type { NextRequest } from "next/server";
import { parseBookIds } from "@/lib/book-ids";
import { getDescriptions } from "@/lib/books";

/** The descriptions of many books at once, by their Hardcover id. */
export async function GET(request: NextRequest) {
  const ids = parseBookIds(request.nextUrl.searchParams, 100);
  if (!ids) return Response.json({ error: "Invalid ids" }, { status: 400 });

  try {
    // The browser keeps the answer for a day.
    return Response.json(await getDescriptions(ids), {
      headers: { "Cache-Control": "private, max-age=86400" },
    });
  } catch (error) {
    console.error("Descriptions failed:", error);
    return Response.json({ error: "Lookup failed" }, { status: 502 });
  }
}
