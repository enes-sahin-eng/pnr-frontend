/**
 * Sunucu tarafı (RSC, sitemap) backend'e doğrudan gider.
 * Tarayıcı ise her zaman göreli /api/... adresini kullanır; next.config.ts'deki
 * rewrite isteği backend'e iletir. Böylece çerezler sitenin kendi alan adında
 * kalır. Backend adresi değişirse sadece ortam değişkeni güncellenir.
 */
const SERVER_API_BASE = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "https://pnr-backend-api-f5z7.onrender.com"
).replace(/\/+$/, "");

export const apiUrl = (path: string) => {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return typeof window === "undefined"
    ? `${SERVER_API_BASE}${normalized}`
    : normalized;
};

// Backend askıda kalırsa sayfa ve build da askıda kalmasın.
const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Backend uykuda / çökmüş / bozuk JSON döndürmüş olabilir.
 * Bu yüzden hiçbir zaman throw etmez, başarısızlıkta null döner.
 */
export async function fetchJson<T>(
  path: string,
  init?: RequestInit & { next?: { revalidate?: number; tags?: string[] } },
): Promise<T | null> {
  try {
    const res = await fetch(apiUrl(path), {
      ...init,
      signal: init?.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (error) {
    console.error(`[api] ${path} isteği başarısız:`, error);
    return null;
  }
}

/**
 * Liste bekleyen uçlar için. Ne olursa olsun bir dizi döner,
 * böylece çağıran taraftaki .map() asla patlamaz.
 */
export async function fetchList<T>(
  path: string,
  init?: RequestInit & { next?: { revalidate?: number; tags?: string[] } },
): Promise<T[]> {
  const data = await fetchJson<T[]>(path, init);
  return Array.isArray(data) ? data : [];
}
