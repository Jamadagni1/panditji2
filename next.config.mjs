/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    poweredByHeader: false,
    output: "standalone",
    compress: true,
    experimental: { serverActions: { bodySizeLimit: "6mb" } },
    images: { formats: ["image/avif", "image/webp"] }
};
export default nextConfig;
