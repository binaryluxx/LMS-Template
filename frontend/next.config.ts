import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // @phosphor-icons/react mengekspor ribuan ikon; hanya impor yang dipakai
    // boleh masuk bundle agar JS lebih kecil di koneksi sekolah.
    optimizePackageImports: ["@phosphor-icons/react"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "fastly.picsum.photos" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "encrypted-tbn0.gstatic.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  async headers() {
    // Foto publik jarang berubah; kurangi request berulang dari ratusan siswa.
    const cache = "public, max-age=86400, stale-while-revalidate=604800";
    return [
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: cache }] },
      // Security headers untuk mencegah XSS dan clickjacking
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  async rewrites() {
    const backend = process.env.BACKEND_API_URL;
    if (!backend) return [];
    return [
      { source: "/api/revalidate", destination: "/api/revalidate" },
      { source: "/api/:path*", destination: `${backend}/api/:path*` },
      { source: "/uploads/:path*", destination: `${backend}/uploads/:path*` },
    ];
  },
};

export default nextConfig;