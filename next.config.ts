import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // 'unsafe-eval' is required by React/Turbopack in dev mode only
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com https://www.googletagmanager.com`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https: https://www.google-analytics.com https://www.googletagmanager.com",
      "frame-src https://challenges.cloudflare.com",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

// Article slugs live on disk, which proxy.ts cannot read once deployed, so the
// list is inlined at build time (restart `next dev` after adding an article).
const blogSlugs = fs
  .readdirSync(path.join(process.cwd(), "content", "blog", "en"))
  .filter((fileName) => fileName.endsWith(".md"))
  .map((fileName) => fileName.replace(/\.md$/, ""));

const nextConfig: NextConfig = {
  env: { BLOG_SLUGS: blogSlugs.join(",") },
  images: {
    // Every format x quality x width is a billed transformation, and past the
    // plan's quota uncached variants answer 402. 45 is for certificate
    // thumbnails; everything else uses the default 75.
    formats: ["image/webp"],
    qualities: [45, 75],
    localPatterns: [
      {
        pathname: "/images/**",
      },
      {
        pathname: "/logo.png",
        search: "?v=logo-20260626",
      },
      {
        pathname: "/logo.png",
        search: "",
      },
    ],
  },
  // Map dotted .well-known paths to app routes (app router ignores folders
  // that begin with a dot, so the handlers live under /well-known/*).
  async rewrites() {
    return [
      { source: "/.well-known/api-catalog", destination: "/well-known/api-catalog" },
      { source: "/.well-known/api-docs", destination: "/well-known/api-docs" },
      { source: "/.well-known/health", destination: "/well-known/health" },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "zysfiber.com",
          },
        ],
        destination: "https://www.zysfiber.com/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
