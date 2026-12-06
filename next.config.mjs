/** @type {import('next').NextConfig} */
const config = {
  poweredByHeader: false,
  serverExternalPackages: ["@stackd/postgres-client"],
  outputFileTracingExcludes: {
    "/*": [".data/**/*", "**/*.sqlite", "**/*.sqlite-wal", "**/*.sqlite-shm"],
  },
  async redirects() {
    return [{source: "/index.html", destination: "/", permanent: false}];
  },
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
};
export default config;
