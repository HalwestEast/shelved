import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Pages about yourself, such as your profile, stay in the memory of the
    // browser for 5 minutes. Going back to one doesn't ask the server again. A
    // change, a login or signing out empties that memory straight away.
    staleTimes: { dynamic: 300 },
  },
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
    // A cover's address never gets another picture, so keep copies for a year.
    minimumCacheTTL: 60 * 60 * 24 * 365,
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
