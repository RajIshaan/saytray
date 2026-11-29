import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // self-contained server bundle for Docker (server.js in .next/standalone)
  output: "standalone",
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
