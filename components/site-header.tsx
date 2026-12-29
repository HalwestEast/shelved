import localFont from "next/font/local";
import Link from "next/link";

// Boska Medium, from fontshare.com. Its licence is free for every website, but
// doesn't allow sharing the file itself, such as in a public repository.
const boska = localFont({
  src: "../app/fonts/boska-medium.woff2",
  weight: "500",
  adjustFontFallback: "Times New Roman", // the most similar font while it loads
});

// On the homepage it lies on top of the book wheel, which starts to fade right
// below it. If you change the height, change the fade in classics-wheel.tsx.
export function SiteHeader() {
  return (
    <header className="relative z-10 border-b border-line">
      <div className="page-width flex h-18 items-center justify-between">
        <Link
          href="/"
          // Otherwise every page also loads the font of the homepage's headline.
          prefetch={false}
          className={`text-2xl font-medium tracking-tight ${boska.className}`}
        >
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
