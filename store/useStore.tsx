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
  setUser: (User: User) => void;
  // Oturum sunucuda düştüğünde kullanıcıyı temizler, sepeti korur.
  clearUser: () => void;
  logout: () => void;
  addToCart: (cart: CartItem) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  setDesign: (design: SavedDesign | null) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      cart: [],
      design: null,
      setUser: (user) => set({ user: user }),
      clearUser: () => set({ user: null }),
      logout: () => set({ user: null, cart: [], design: null }),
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
        })),
      updateQuantity: (id, quantity) =>
        set((state) => ({
          cart: state.cart.map((c) =>
            c.id === id ? { ...c, quantity: Math.max(1, quantity) } : c,
          ),
        })),
      clearCart: () => set({ cart: [], design: null }),
      setDesign: (design) => set({ design }),
    }),
    { name: "pnr-storage" },
  ),
);
