import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // No `output: "standalone"`: `next start` cannot serve standalone trees' static chunks, and
  // the workshop is served plain with `next start -p PORT`.
  cacheComponents: true,
  partialPrefetching: true,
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
