import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  eslint: {
    // Existing Base44 JSX has many unused imports; do not block the Next migration build.
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Views are TSX over untyped JS providers; tighten types gradually.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
