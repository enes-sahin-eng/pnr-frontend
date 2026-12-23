"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Sunucuda false, tarayıcıda true döner.
 *
 * zustand/persist sepeti localStorage'dan senkron okur; sunucuda ise sepet
 * her zaman boştur. Bu değere doğrudan bakan bir JSX hydration uyuşmazlığı
 * verir. useSyncExternalStore, ilk hydration render'ında sunucu değerini
 * kullanıp sonrasında istemci değerine geçtiği için uyuşmazlık oluşmaz —
 * ve useEffect + setState kalıbının aksine ekstra bir render tetiklemez.
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}
