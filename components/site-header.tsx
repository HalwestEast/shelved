import Link from "next/link";

// On the homepage it lies on top of the book wheel, which starts to fade right
// below it. If you change the height, change the fade in classics-wheel.tsx.
export function SiteHeader() {
  return (
    <header className="relative z-10 border-b border-line">
      <div className="page-width flex h-18 items-center justify-between">
        <Link href="/" className="text-2xl font-light tracking-tight">
          Shelved
        </Link>
        <nav>
          <Link
            href="/lists"
            className="text-xs tracking-widest text-muted uppercase transition-colors hover:text-foreground"
          >
            Lists
          </Link>
        </nav>
      </div>
    </header>
  );
}
