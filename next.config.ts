import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  eslint: {
    // Existing Base44 JSX has many unused imports; do not block the Next migration build.
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Gradual typing across recently converted TSX modules.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
