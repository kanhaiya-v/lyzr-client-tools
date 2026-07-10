import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Transpile the workspace package's TypeScript source directly.
  transpilePackages: ["lyzr-client-tools"],
};

export default nextConfig;
