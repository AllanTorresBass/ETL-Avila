import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Reader pages query Neon on every request; Cache Components conflicts with force-dynamic.
  cacheComponents: false,
  // Profile photos are capped at 2 MB; the default action body limit is 1 MB.
  experimental: {
    serverActions: { bodySizeLimit: "3mb" },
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
