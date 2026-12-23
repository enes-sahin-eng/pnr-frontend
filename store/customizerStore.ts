import { create } from 'zustand';

export interface BaseBag {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  marka?: string;
}

export interface Accessory {
  id: string; // instance id
  productId: string; // backend product id
  name: string;
  price: number;
  imageUrl: string;
  marka?: string;
  // Çalışma alanına göre yüzde (0-100).
  x: number;
  y: number;
}

interface CustomizerState {
  baseBag: BaseBag | null;
  accessories: Accessory[];
  setBaseBag: (bag: BaseBag | null) => void;
  addAccessory: (accessory: Omit<Accessory, 'id'>) => void;
  updateAccessoryPosition: (id: string, x: number, y: number) => void;
  removeAccessory: (id: string) => void;
  clearCustomizer: () => void;
}

export const useCustomizerStore = create<CustomizerState>((set) => ({
  baseBag: null,
  accessories: [],
  setBaseBag: (bag) => set({ baseBag: bag }),
  addAccessory: (accessory) => set((state) => ({
    accessories: [
      ...state.accessories,
      { ...accessory, id: crypto.randomUUID() }
    ]
  })),
  updateAccessoryPosition: (id, x, y) => set((state) => ({
    accessories: state.accessories.map((acc) => 
      acc.id === id ? { ...acc, x, y } : acc
    )
  })),
  removeAccessory: (id) => set((state) => ({
    accessories: state.accessories.filter((acc) => acc.id !== id)
  })),
  clearCustomizer: () => set({ baseBag: null, accessories: [] }),
}));
