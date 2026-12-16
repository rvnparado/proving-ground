import type { NextConfig } from "next";
import pkg from "./package.json";

// cacheComponents is off on purpose: the root layout reads cookies (theme, motion,
// niche) to render <html> attributes server-side with no flash. This small,
// deterministic practice site does not need partial prerendering.
const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_RUNNER_VERSION: process.env.VERCEL_GIT_COMMIT_SHA ?? pkg.version,
  },
  // The exercise runner runs Python in a worker that waits for answers from the page
  // (SharedArrayBuffer), which browsers allow only on cross-origin isolated pages. The site
  // loads nothing from other origins, so these headers change nothing else.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
    ];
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
