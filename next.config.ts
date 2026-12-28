import path from "node:path";
import type { NextConfig } from "next";

// Backend adresi. Tarayıcı bu adresi hiç görmez: /api/* istekleri aşağıdaki
// rewrite ile sitenin kendi alan adı üzerinden backend'e iletilir. Böylece
// oturum çerezleri birinci taraf olur ve CORS gerekmez.
const API_ORIGIN = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "https://pnr-backend-api-f5z7.onrender.com"
).replace(/\/+$/, "");

// Ürün listesi sitenin içinde (public/veri): backend uyusa da mağaza açılır.
// Yönetim panelindeki değişiklikler hemen görünsün istenirse KATALOG=api.
const PACKAGED = process.env.KATALOG !== "api";
// Yalnız okuma sitedeki listeden döner: panelin yazma istekleri (POST) gövde taşır, onlar backend'e geçer.
const READ_ONLY = { missing: [{ type: "header" as const, key: "content-type" }] };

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
    // Vercel'in ücretsiz planı ayda 5000 yeni resim boyutu üretir: az boy, uzun önbellek.
    // 96, 640 ve 1920 yönetim panelinde elle yazılı; listeden çıkmasın.
    deviceSizes: [640, 828, 1080, 1920],
    imageSizes: [96, 160, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 31,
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
  async redirects() {
    return [
      {
        // Aynı site iki adresten açılmasın: eski Vercel adresi asıl adrese gider. Dal önizlemeleri etkilenmez.
        source: "/:path*",
        has: [{ type: "host", value: "pnr-frontend.vercel.app" }],
        destination: "https://www.pnrcantatolye.com/:path*",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      ...(PACKAGED
        ? [
            { source: "/api/products", destination: "/veri/urunler.json", ...READ_ONLY },
            { source: "/api/categories", destination: "/veri/kategoriler.json", ...READ_ONLY },
            { source: "/api/workshop/yarns", destination: "/veri/ipler.json", ...READ_ONLY },
          ]
        : []),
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
        // Atölye resimlerinin adresinde özet var (?v=…): resim değişince adres de değişir.
        source: "/workshop/:path*",
        has: [{ type: "query", key: "v" }],
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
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
