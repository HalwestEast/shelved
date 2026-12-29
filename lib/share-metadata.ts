import "server-only";
import type { Metadata } from "next";
import { getSiteOrigin } from "@/lib/site-origin";

/** What chat apps and search engines show with a link to a page. */
export async function getShareMetadata({
  title,
  description,
  path,
  card,
  isHidden = false,
}: {
  title: string;
  description: string;
  path: string;
  card: string;
  /** Keeps the page out of search engines. */
  isHidden?: boolean;
}): Promise<Metadata> {
  const images = [{ url: card, width: 1200, height: 630, alt: title }];
  return {
    metadataBase: await getSiteOrigin(),
    title: `${title} · Shelved`,
    description,
    openGraph: {
      title,
      description,
      images,
      url: path,
      siteName: "Shelved",
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description, images },
    robots: isHidden ? { index: false } : undefined,
  };
}
