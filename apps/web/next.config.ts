import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@presswin/shared", "@presswin/stellar", "@presswin/draw-engine"],
  poweredByHeader: false,
};

export default nextConfig;
