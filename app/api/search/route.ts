import type { NextRequest } from "next/server";
import { searchBooks } from "@/lib/books";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 200);
  if (!query) {
    return Response.json({ error: "q is required" }, { status: 400 });
  }

  try {
    return Response.json(await searchBooks(query));
  } catch (error) {
    console.error("Book search failed:", error);
    return Response.json({ error: "Search failed" }, { status: 502 });
  }
}
