import type { NextConfig } from "next";

const REQUESTS_URL = process.env.MFE_REQUESTS_URL || "http://localhost:3001";
const BILLING_URL = process.env.MFE_BILLING_URL || "http://localhost:3002";

const nextConfig: NextConfig = {
    async rewrites() {
        return [
            {
                source: "/requests",
                destination: `${REQUESTS_URL}/requests`,
            },
            {
                source: "/requests/:path*",
                destination: `${REQUESTS_URL}/requests/:path*`,
            },
            {
                source: "/billing",
                destination: `${BILLING_URL}/billing`,
            },
            {
                source: "/billing/:path*",
                destination: `${BILLING_URL}/billing/:path*`,
            },
        ];
    },
    transpilePackages: ["@portal/db"],
};

export default nextConfig;
