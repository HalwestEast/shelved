import localFont from "next/font/local";
import Link from "next/link";
import { Suspense } from "react";
import { AccountLink } from "@/components/account-link";
import { ListsMenu } from "@/components/lists-menu";
import { AccountLinkSkeleton } from "@/components/skeletons";

// Boska Bold, from fontshare.com. Its licence is free for every website, but
// doesn't allow sharing the file itself, such as in a public repository.
const boska = localFont({
  src: "../app/fonts/boska-bold.woff2",
  weight: "700",
  adjustFontFallback: "Times New Roman", // the most similar font while it loads
});

// On the homepage it lies on top of the book wheel, which starts to fade right
// below it. If you change the height, also change `wheel-fade` in globals.css
// and the place of the menu in lists-menu.tsx.
export function SiteHeader() {
  return (
    <header className="relative z-10 border-b border-line">
      <div className="page-width flex h-18 items-center justify-between">
        <Link
          href="/"
          // Otherwise every page also loads the font of the homepage's headline.
          prefetch={false}
          className={`text-4xl font-bold tracking-tight ${boska.className}`}
        >
          Shelved
        </Link>
        <div className="flex items-center gap-2">
          {/* Only this waits for the session. The rest of the page doesn't. */}
          <Suspense fallback={<AccountLinkSkeleton />}>
            <AccountLink />
          </Suspense>
          <ListsMenu />
        </div>
      </div>
    </header>
  );
}
