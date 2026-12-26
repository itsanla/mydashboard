import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // dev server diakses lewat domain; endpoint MCP dimatikan karena domainnya publik
  allowedDevOrigins: ["dash.harpanda.com"],
  experimental: { mcpServer: false },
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
