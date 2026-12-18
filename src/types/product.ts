
export type ProductCategory = string;
  | 'All'
  | 'Home Decor'
  | 'Lighting'
  | 'Apparel'
  | 'Accessories'
  | 'Electronics'
  | 'Keychain'
  | 'Gadget';

export type ProductStatus = 'published' | 'draft';

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Exclude<ProductCategory, 'All'>;
  categoryId?: string;
  price: number;
  discountPrice?: number;
  sizePrices?: Record<string, number>;
  bulkDiscount?: {
    minQty: number;
    percentOff: number;
  };
  description: string;
  image: string;
  images?: string[];
  stock: number;
  sizes?: string[];
  colors?: string[];
  tags?: string[];
  status?: ProductStatus;
  featured?: boolean;
  isDemo?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
}

export type PageView =
  | 'home'
  | 'shop'
  | 'product'
  | 'about'
  | 'login'
  | 'account'
  | 'admin'
  | 'checkout';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
}

export type PaymentMethod = 'cod' | 'razorpay_test';

export interface ShippingAddress {
  fullName: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface OrderItemRecord {
  id: string;
  product_name: string;
  unit_price: number;
  quantity: number;
  selected_size: string | null;
  selected_color: string | null;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  shipping_address: ShippingAddress;
  subtotal: number;
  shipping_fee: number;
  total: number;
  payment_method: PaymentMethod;
  payment_status: string;
  order_status: string;
  created_at: string;
  order_items: OrderItemRecord[];
}
