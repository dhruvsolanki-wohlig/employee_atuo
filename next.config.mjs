/** @type {import('next').NextConfig} */
const nextConfig = {
  // Mark native/binary packages as external to avoid webpack bundling issues
  experimental: {
    serverComponentsExternalPackages: [
      'puppeteer-core',
      '@sparticuz/chromium',
      'xlsx',
    ],
  },
};

export default nextConfig;
