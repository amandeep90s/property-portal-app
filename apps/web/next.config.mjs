import createNextIntlPlugin from "next-intl/plugin";

import { loadRootEnv } from "./load-root-env.mjs";

loadRootEnv();

const isProduction = process.env.NODE_ENV === "production";

function getPublicMediaRemotePatterns() {
  const raw = process.env.PUBLIC_MEDIA_BASE_URL?.trim();
  if (!raw) return [];
  try {
    const parsed = new URL(raw);
    if (
      parsed.protocol !== "https:" ||
      !parsed.hostname ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash
    ) {
      return [];
    }
    return [
      {
        protocol: "https",
        hostname: parsed.hostname,
        ...(parsed.port ? { port: parsed.port } : {}),
        pathname: "/**",
      },
    ];
  } catch {
    return [];
  }
}

const publicMediaRemotePatterns = getPublicMediaRemotePatterns();

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  ...(publicMediaRemotePatterns.length > 0 ? { images: { remotePatterns: publicMediaRemotePatterns } } : {}),
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          ...(isProduction
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains",
                },
              ]
            : []),
        ],
      },
      {
        source: "/verify-email",
        headers: [
          {
            key: "Referrer-Policy",
            value: "no-referrer",
          },
        ],
      },
      {
        source: "/reset-password",
        headers: [
          {
            key: "Referrer-Policy",
            value: "no-referrer",
          },
        ],
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
