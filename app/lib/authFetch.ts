/**
 * Yalnızca tarayıcıda kullanılır. Access token 15 dakikada bitiyor;
 * 401 gelirse bir kez refresh uç noktasını çağırıp isteği tekrarlar.
 * Aynı anda birden çok istek 401 alırsa tek bir refresh isteği paylaşılır.
 */
let refreshing: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = fetch("/api/user/refresh", {
      method: "POST",
      credentials: "same-origin",
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export async function authFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const send = () => fetch(path, { credentials: "same-origin", ...init });

  const res = await send();
  if (res.status !== 401) return res;

  return (await refreshSession()) ? send() : res;
}

/** Sunucudaki oturumu kapatır (httpOnly çerezler sadece sunucuda silinebilir). */
export async function logoutRequest(): Promise<void> {
  try {
    await fetch("/api/user/logout", {
      method: "POST",
      credentials: "same-origin",
    });
  } catch {
    // Backend ulaşılamıyorsa istemci durumu yine temizlenir.
  }
}
