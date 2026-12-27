import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SavedDesign } from "@/app/lib/types";

export type Role = "ADMIN" | "DESIGNER" | "CUSTOMER";

interface User {
  fullname: string;
  email: string;
  // Yalnızca arayüzde "Yönetim" bağlantısını göstermek için. Yetki kontrolü
  // her zaman backend'de yapılır.
  role?: Role;
}

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string;
}

interface AppState {
  user: User | null;
  cart: CartItem[];
  // Atölyede yapılan ve siparişle birlikte gönderilecek tasarım.
  design: SavedDesign | null;
  /** Tasarımla birlikte sepete giren ürünler; tasarım yenilenince önce bunlar çıkar. */
  designParts: string[];
  setUser: (User: User) => void;
  // Oturum sunucuda düştüğünde kullanıcıyı temizler, sepeti korur.
  clearUser: () => void;
  logout: () => void;
  addToCart: (cart: CartItem) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  setDesign: (design: SavedDesign | null) => void;
  /** Tasarımı parçalarıyla ekler; sepetteki önceki tasarımın yerine geçer. */
  addDesign: (design: SavedDesign, parts: CartItem[]) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      cart: [],
      design: null,
      designParts: [],
      setUser: (user) => set({ user: user }),
      clearUser: () => set({ user: null }),
      logout: () => set({ user: null, cart: [], design: null, designParts: [] }),
      addToCart: (item) =>
        set((state) => {
          const exsistItem = state.cart.find((c) => c.id === item.id);
          if (exsistItem) {
            return {
              cart: state.cart.map((c) =>
                c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c,
              ),
            };
          }
          return {
            cart: [...state.cart, { ...item, quantity: 1 }],
          };
        }),
      removeFromCart: (id) =>
        set((state) => ({
          cart: state.cart.filter((c) => c.id !== id),
          designParts: state.designParts.filter((p) => p !== id),
        })),
      updateQuantity: (id, quantity) =>
        set((state) => ({
          cart: state.cart.map((c) =>
            c.id === id ? { ...c, quantity: Math.max(1, quantity) } : c,
          ),
        })),
      clearCart: () => set({ cart: [], design: null, designParts: [] }),
      setDesign: (design) => set({ design, designParts: [] }),
      addDesign: (design, parts) =>
        set((state) => {
          const cart = state.cart.map((c) => ({ ...c, quantity: c.quantity - state.designParts.filter((p) => p === c.id).length }));
          for (const p of parts) {
            const same = cart.find((c) => c.id === p.id);
            if (same) same.quantity += 1;
            else cart.push({ ...p, quantity: 1 });
          }
          return { design, cart: cart.filter((c) => c.quantity > 0), designParts: parts.map((p) => p.id) };
        }),
    }),
    { name: "pnr-storage" },
  ),
);
