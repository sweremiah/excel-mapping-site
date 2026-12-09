import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["excel-mapping", "lucide-react"],
  outputFileTracingRoot: path.join(process.cwd()),
  webpack: (config, { isServer }) => {
    config.resolve = config.resolve ?? {};
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
        process: path.resolve(
          process.cwd(),
          "node_modules/next/dist/compiled/process/browser.js",
        ),
        buffer: false,
      };
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
        stream: false,
        buffer: false,
      };
    }
    return config;
  },
};

export default nextConfig;
