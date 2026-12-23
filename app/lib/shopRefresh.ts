"use server";

import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import { fetchJson } from "./api";

/**
 * Yönetimde bir ürün ya da kategori değişince mağaza sayfalarının önbelleğini
 * düşürür; değişiklik beklemeden görünür. Yalnızca yönetici oturumuyla çalışır.
 */
export async function refreshShop(): Promise<void> {
  const profile = await fetchJson<{ role?: string }>("/api/user/profil", {
    headers: { Cookie: (await cookies()).toString() },
    cache: "no-store",
  });
  if (profile?.role === "ADMIN" || profile?.role === "DESIGNER") updateTag("katalog");
}
