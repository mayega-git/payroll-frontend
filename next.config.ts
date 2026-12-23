import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

const withNextIntl = createNextIntlPlugin("./src/shared/i18n/request.ts");

const BUILD_NUMBER = "1";

const nextConfig: NextConfig = {
  // Build autonome pour l'image Docker (.next/standalone + server.js).
  output: "standalone",
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_APP_VARIANT: "paie",
    NEXT_PUBLIC_BUILD_NUMBER: BUILD_NUMBER,
  },
  experimental: {
    // Allow imports of large packages without bundling overhead
    optimizePackageImports: ["lucide-react", "date-fns", "@tanstack/react-query"],
  },
  serverExternalPackages: ["pino", "pino-pretty", "@react-pdf/renderer"],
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
      {
        // The service worker must never be cached by the browser, so an update ships instantly.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
