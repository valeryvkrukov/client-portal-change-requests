import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    basePath: "/requests",
    transpilePackages: ["@portal/db"],
};

export default nextConfig;
