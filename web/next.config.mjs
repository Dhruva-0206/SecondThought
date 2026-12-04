/** @type {import('next').NextConfig} */
const nextConfig = {
  // shared/ (the contract) and server/config (the rules that get hashed) live outside /web.
  experimental: { externalDir: true },
  reactStrictMode: true,
};
export default nextConfig;
