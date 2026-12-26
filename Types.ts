export interface StudioPack {
  id: string;
  handle: string;
  title: string;
  description: string;
  category: "Crediti AI" | "Asset 3D" | "Enterprise";
  price: string;
  currencyCode: string;
  variantId: string;
  imageUrl: string;
  badge?: string;
}

export interface CartAttribute {
  key: string;
  value: string;
}

export interface CartLine {
  id: string;
  quantity: number;
  title: string;
  variantTitle: string;
  price: string;
  currencyCode: string;
  imageUrl?: string;
  attributes: CartAttribute[];
}

export interface ShopifyCart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  subtotalAmount: string;
  currencyCode: string;
  lines: CartLine[];
}
