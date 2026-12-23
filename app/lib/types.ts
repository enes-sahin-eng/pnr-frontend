export type Lang = "tr" | "en";

export interface Category {
  id: string;
  name: string;
  description?: string | null;
  createdAt?: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  stock?: number;
  type: "BASE_BAG" | "ACCESSORY";
  imageUrl?: string | null;
  marka?: string | null;
  categoryId?: string | null;
  category?: Category | null;
  createdAt?: string;
}

/** Atölyedeki bir öğenin önizleme bilgisi (x/y çalışma alanına göre yüzde). */
export interface DesignPiece {
  productId: string;
  name: string;
  imageUrl: string;
  x: number;
  y: number;
}

/** Sepette tutulan tasarım. Backend'e sadece id ve konumlar gider. */
export interface SavedDesign {
  /** name mağazaya gider, hep Türkçedir; nameEn yalnız İngilizce sayfada gösterilir. */
  baseBag: { productId: string; name: string; nameEn?: string; imageUrl: string };
  accessories: DesignPiece[];
  /** Fotoğraflı atölyede bu tasarımı aynen açan adres sorgusu (canta=…&yuzey=…). */
  query?: string;
}

/** Backend'de siparişle saklanan tasarım. */
export interface StoredDesign {
  baseBagId: string;
  accessories: { productId: string; x: number; y: number }[];
}

export type OrderStatus = "PENDING" | "PAID" | "SHIPPED" | "DELIVERED";

export interface Order {
  id: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  contactPhone?: string | null;
  note?: string | null;
  design?: StoredDesign | null;
  user?: { id: string; fullname: string; email: string };
  items: {
    id: string;
    quantity: number;
    price: number;
    product: { id: string; name: string; imageUrl?: string | null } | null;
  }[];
}

export interface CustomizerDictionary {
  page_title?: string;
  page_desc?: string;
  select_bag?: string;
  select_bag_desc?: string;
  tabs_bags?: string;
  tabs_accs?: string;
  empty_accs?: string;
  total?: string;
  add_to_cart?: string;
}
