/** @type {import('next').NextConfig} */
const nextConfig = {
  // shared/ (the contract) and server/config (the rules that get hashed) live outside /web.
  experimental: { externalDir: true },
  reactStrictMode: true,
  // A second build folder lets a production build run next to a running `web:dev`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};
export default nextConfig;
