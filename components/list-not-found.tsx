import Link from "next/link";

export function ListNotFound() {
  return (
    <>
      <h1 className="border-b border-line pb-4 text-3xl font-light tracking-tight">
        List not found
      </h1>
      <p className="mt-4 text-muted">
        It may have been deleted. Ask the person who sent you the link.
      </p>
      <Link
        href="/lists"
        className="mt-4 inline-block underline underline-offset-4"
      >
        All lists
      </Link>
    </>
  );
}
