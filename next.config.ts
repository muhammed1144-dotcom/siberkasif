import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg", "@electric-sql/pglite", "bcryptjs"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
