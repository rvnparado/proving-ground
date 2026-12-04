import type { NextConfig } from "next";

// cacheComponents is off on purpose: the root layout reads cookies (theme, motion,
// niche) to render <html> attributes server-side with no flash. This small,
// deterministic practice site does not need partial prerendering.
const nextConfig: NextConfig = {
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
