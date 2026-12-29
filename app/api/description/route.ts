import type { NextRequest } from "next/server";
import { findDescription } from "@/lib/books";
import { CACHE } from "@/lib/cache-headers";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const title = params.get("title")?.slice(0, 300);
  if (!title) {
    return Response.json({ error: "title is required" }, { status: 400 });
  }

  try {
    const found = await findDescription({
      title,
      author: params.get("author")?.slice(0, 200) || undefined,
      isbn: params.get("isbn")?.match(/^\d{13}$/)?.[0],
      hardcoverId: Number(params.get("hardcoverId")?.match(/^\d{1,9}$/)?.[0]),
    });
    return Response.json(found, {
      headers: { "Cache-Control": CACHE.book },
    });
  } catch (error) {
    console.error("Description lookup failed:", error);
    return Response.json({ error: "Lookup failed" }, { status: 502 });
  }
}
