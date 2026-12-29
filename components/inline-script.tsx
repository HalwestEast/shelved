"use client";

/**
 * A script that the browser runs while it reads the page, so before it shows
 * anything. It only runs when a page is opened or reloaded, not after a click on
 * a link. React warns about scripts in the browser, so there it is plain text.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
