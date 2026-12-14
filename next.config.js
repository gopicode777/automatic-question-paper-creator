/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["puppeteer-core", "@sparticuz/chromium", "pdf-parse"],
    outputFileTracingIncludes: {
      "/api/export/pdf": ["./node_modules/@sparticuz/chromium/bin/**"],
      "/api/export/images": ["./node_modules/@sparticuz/chromium/bin/**"],
    },
  },
};

module.exports = nextConfig;
