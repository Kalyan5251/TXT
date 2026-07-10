import type { NextConfig } from "next";

// Cache busting trigger comment
const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    domains: ["lh3.googleusercontent.com"], // Google Auth avatars
  },
};

export default nextConfig;
