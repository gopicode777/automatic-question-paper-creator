/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["puppeteer", "pdf-parse"],
  },
};

module.exports = nextConfig;
