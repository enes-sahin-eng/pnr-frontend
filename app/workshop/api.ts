import { adminRequest, jsonBody } from "@/app/components/admin/adminApi";
import type { AccessoryAsset, BagBody, YarnMaterial } from "./engine/types";

/*
 * Atölye verisinin istemci tarafı. Yazma işlemleri yönetim yetkisi ister
 * (backend kontrol eder); okuma uçları herkese açıktır (yalnızca yayındakiler).
 */

export type BagBodyInput = Omit<BagBody, "id">;

const list = async <T>(path: string): Promise<T[]> => {
  const res = await fetch(path, { cache: "no-store" }).catch(() => null);
  if (!res?.ok) return [];
  const data = await res.json().catch(() => null);
  return Array.isArray(data) ? (data as T[]) : [];
};

export const fetchPublishedBodies = () => list<BagBody>("/api/workshop/bags");
export const fetchPublishedAssets = () => list<AccessoryAsset>("/api/workshop/accessories");

export const fetchAllBodies = () => adminRequest<BagBody[]>("/api/workshop/bags/all");
export const fetchAllAssets = () => adminRequest<AccessoryAsset[]>("/api/workshop/accessories/all");

export const createBody = (input: BagBodyInput) =>
  adminRequest<BagBody>("/api/workshop/bags", jsonBody("POST", input));

export const updateBody = (id: string, input: Partial<BagBodyInput>) =>
  adminRequest<BagBody>(`/api/workshop/bags/${encodeURIComponent(id)}`, jsonBody("PATCH", input));

export const deleteBody = (id: string) =>
  adminRequest(`/api/workshop/bags/${encodeURIComponent(id)}`, { method: "DELETE" });

const assetPath = (catalogRef: string, part: number) =>
  `/api/workshop/accessories/${encodeURIComponent(catalogRef)}?part=${part}`;

export const saveAsset = (asset: AccessoryAsset) => {
  const { catalogRef, part, kind, imageUrl, imageWidth, imageHeight, mount, rigidity, lengthCm, ends, published } = asset;
  return adminRequest<AccessoryAsset>(
    assetPath(catalogRef, part),
    jsonBody("PUT", { kind, imageUrl, imageWidth, imageHeight, mount, rigidity, lengthCm, ends, published }),
  );
};

export const deleteAsset = (catalogRef: string, part: number) =>
  adminRequest(assetPath(catalogRef, part), { method: "DELETE" });

// --- Çanta ipleri (gövde malzemesi) ---------------------------------------------

/** Herkese açık: yayındaki ipler (müşteri atölyesi). */
export const fetchPublishedYarns = () => list<YarnMaterial>("/api/workshop/yarns");
export const fetchAllYarns = () => adminRequest<YarnMaterial[]>("/api/workshop/yarns/all");

const yarnPath = (catalogRef: string) => `/api/workshop/yarns/${encodeURIComponent(catalogRef)}`;

export const saveYarn = ({ catalogRef, yarn, swatches, published }: YarnMaterial) =>
  adminRequest<YarnMaterial>(yarnPath(catalogRef), jsonBody("PUT", { yarn, swatches, published }));

export const deleteYarn = (catalogRef: string) => adminRequest(yarnPath(catalogRef), { method: "DELETE" });
