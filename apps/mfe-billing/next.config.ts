import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    basePath: "/billing",
    transpilePackages: ["@portal/db"],
};

export default nextConfig;
