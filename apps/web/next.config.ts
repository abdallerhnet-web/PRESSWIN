import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@presswin/shared"],
  poweredByHeader: false,
};

export default nextConfig;
