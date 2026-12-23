/**
 * next.config.ts -> images.remotePatterns ile aynı listede kalmalı.
 * İzinli olmayan bir host next/image içinde runtime hatası fırlatır,
 * o yüzden bilinmeyen host'ları placeholder'a düşürüyoruz.
 */
const ALLOWED_IMAGE_HOSTS = ["cdn.dsmcdn.com", "placehold.co", "www.pnrcantaksesuar.com"];

// Yönetim panelinden yüklenen görseller Supabase Storage'ın herkese açık yolunda.
const isSupabasePublicImage = (hostname: string, pathname: string) =>
  hostname.endsWith(".supabase.co") &&
  pathname.startsWith("/storage/v1/object/public/");

const placeholder = (text: string, size: number, color: string) =>
  `https://placehold.co/${size}x${size}/transparent/${color}.png?text=${encodeURIComponent(
    text || "Gorsel Yok",
  )}`;

/**
 * Ürünlerin çoğunda imageUrl boş; boş/geçersiz/izinsiz host durumlarında
 * next/image'in patlamaması için her zaman geçerli bir src döner.
 */
export function productImage(
  url: string | null | undefined,
  alt: string,
  size = 400,
  color = "800020",
): string {
  if (!url) return placeholder(alt, size, color);

  try {
    const { hostname, pathname, protocol } = new URL(url);
    if (protocol !== "https:" && protocol !== "http:") {
      return placeholder(alt, size, color);
    }
    if (
      !ALLOWED_IMAGE_HOSTS.includes(hostname) &&
      !isSupabasePublicImage(hostname, pathname)
    ) {
      return placeholder(alt, size, color);
    }
    return url;
  } catch {
    // Göreli yol (/images/... gibi) public klasöründen servis edilir.
    if (url.startsWith("/")) return url;
    return placeholder(alt, size, color);
  }
}

/**
 * Mağaza fotoğrafları "_min" ekli küçük sürümle (720 px) kayıtlı; aynı adresin
 * eksiz hali orijinal boydur. Yalnızca tek büyük fotoğrafta kullanılır: orijinaller
 * birkaç MB olabildiği için listelerde küçük sürüm kalır.
 */
export const fullSizeImage = (url: string) =>
  url.includes("www.pnrcantaksesuar.com/") ? url.replace(/_min(\.\w+)$/, "$1") : url;
