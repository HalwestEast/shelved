import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Used by the cover shader, the homepage scene and list covers.
    remotePatterns: [
      { protocol: "https", hostname: "assets.hardcover.app" },
      {
        protocol: "https",
        hostname: "books.google.com",
        pathname: "/books/content",
      },
    ],
    // 448 is the default list plus one, for sharp covers in lists.
    imageSizes: [32, 48, 64, 96, 128, 256, 384, 448],
    qualities: [75, 90],
    // A cover's address never gets another picture, so keep copies for 31 days.
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
