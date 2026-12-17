import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve(__dirname),
  webpack: (config) => {
    config.resolve.modules = [path.resolve(__dirname, "node_modules")];
    return config;
  },
};

export default nextConfig;
