import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker and OpenNext need the self-contained server. Local `next start`
  // stays on the regular build so it can load .env and serve assets.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: [
    "192.168.1.130",
    "192.168.1.130:3000",
    "192.168.1.130:3001",
    "localhost",
    "127.0.0.1",
  ],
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
