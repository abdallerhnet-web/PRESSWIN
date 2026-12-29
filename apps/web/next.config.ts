import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@presswin/shared", "@presswin/stellar", "@presswin/draw-engine"],
  poweredByHeader: false,
  // One evidence file of up to 4 MB.
  experimental: { serverActions: { bodySizeLimit: "4.3mb" } },
};

export default nextConfig;
