import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "br-royal-mouse-b4ebkvik.storage.c-6.us-east-2.aws.neon.tech",
      },
    ],
  },
};

export default nextConfig;
