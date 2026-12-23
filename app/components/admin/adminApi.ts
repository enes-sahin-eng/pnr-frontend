import { authFetch } from "@/app/lib/authFetch";

/**
 * Yönetim paneli istekleri. Hata durumunda backend'in mesajını fırlatır,
 * böylece panel kullanıcıya neden başarısız olduğunu gösterebilir.
 */
export async function adminRequest<T = unknown>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await authFetch(path, init);
  } catch {
    throw new Error("Sunucuya ulaşılamadı.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401) throw new Error("Oturum süresi doldu, tekrar giriş yapın.");
    if (res.status === 403) throw new Error("Bu işlem için yetkiniz yok.");
    throw new Error(data?.msg || `İşlem başarısız (${res.status}).`);
  }
  return data as T;
}

export const jsonBody = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
