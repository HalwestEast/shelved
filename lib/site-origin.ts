import "server-only";
import { headers } from "next/headers";

/** Where this site is, such as https://example.com. Chat apps need that. */
export async function getSiteOrigin() {
  const request = await headers();
  const read = (name: string) => request.get(name)?.split(",")[0].trim();
  const host = read("x-forwarded-host") ?? read("host") ?? "localhost:3000";
  const isLocal = /^(localhost|127\.|192\.168\.)/.test(host);
  const protocol = read("x-forwarded-proto") ?? (isLocal ? "http" : "https");
  return URL.parse(`${protocol}://${host}`) ?? new URL("http://localhost:3000");
}
