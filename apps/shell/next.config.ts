import type { NextConfig } from "next";

const REQUESTS_URL = process.env.MFE_REQUESTS_URL || "http://localhost:3001";
const BILLING_URL = process.env.MFE_BILLING_URL || "http://localhost:3002";

const nextConfig: NextConfig = {
    transpilePackages: ["@portal/db", "@portal/ui"],
    async headers() {
        return [
            {
                source: "/:path*",
                headers: [
                    { key: "X-Frame-Options", value: "DENY" },
                    { key: "X-Content-Type-Options", value: "nosniff" },
                    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                ],
            },
        ];
    },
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
};

export default nextConfig;
