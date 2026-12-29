import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found · Shelved" };

// Next.js has its own page for this, but that one turns black on computers that
// are set to dark.
export default function NotFound() {
  return (
    <main className="page-width pt-10 pb-16">
      <h1 className="border-b border-line pb-4 text-3xl font-light tracking-tight">
        Page not found
      </h1>
      <p className="mt-4 text-muted">There is nothing at this address.</p>
      <Link
        href="/lists"
        className="mt-4 inline-block underline underline-offset-4"
      >
        All lists
      </Link>
    </main>
  );
}
