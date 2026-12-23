import path from "node:path";
import type { NextConfig } from "next";

// Backend adresi. Tarayıcı bu adresi hiç görmez: /api/* istekleri aşağıdaki
// rewrite ile sitenin kendi alan adı üzerinden backend'e iletilir. Böylece
// oturum çerezleri birinci taraf olur ve CORS gerekmez.
const API_ORIGIN = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "https://pnr-backend-api.onrender.com"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Üst klasörlerdeki başka bir lockfile yüzünden
  // Next.js workspace kökünü yanlış tespit ediyordu. Kökü açıkça sabitliyoruz.
  turbopack: {
    root: path.resolve(__dirname),
  },
  // Telefondan yerel ağ üzerinden geliştirme sunucusuna erişim için.
  allowedDevOrigins: ["192.168.1.176"],
  images: {
    // Next 16 varsayılanı yalnızca 75. 95: atölyede ürün fotoğrafı arka plan
    // temizliğine yüksek kalitede girsin diye (ImageUpload "Ürün fotoğrafından başla").
    qualities: [75, 95],
    // Bu liste app/lib/image.ts içindeki ALLOWED_IMAGE_HOSTS ile aynı kalmalı.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.dsmcdn.com",
      },
      {
        protocol: "https",
        hostname: "placehold.co",
      },
      {
        // Mağazanın kendi ürün fotoğrafları.
        protocol: "https",
        hostname: "www.pnrcantaksesuar.com",
        pathname: "/idea/**",
      },
      {
        // Yönetim panelinden yüklenen ürün görselleri.
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_ORIGIN}/api/:path*`,
      },
      {
        // Yönetim panelinden yüklenen görseller (backend diskte tutuyorsa).
        source: "/uploads/:path*",
        destination: `${API_ORIGIN}/uploads/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
