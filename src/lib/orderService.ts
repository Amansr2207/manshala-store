import { supabase } from './supabaseClient';
import type {
  CartItem,
  OrderRecord,
  PaymentMethod,
  Product,
  ProductCategory,
  ShippingAddress,
} from '../types/product';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isDatabaseId(id: string): boolean {
  return UUID_REGEX.test(id);
}

export async function fetchWishlistIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('wishlists')
    .select('product_id')
    .eq('user_id', userId);

  if (error || !data) return [];
  return data.map((row) => row.product_id as string);
}

export async function toggleWishlistDb(
  userId: string,
  productId: string,
  currentlyWishlisted: boolean
): Promise<void> {
  if (!isDatabaseId(productId)) return;

  if (currentlyWishlisted) {
    await supabase
      .from('wishlists')
      .delete()
      .eq('user_id', userId)
      .eq('product_id', productId);
  } else {
    await supabase.from('wishlists').insert({
      user_id: userId,
      product_id: productId,
    });
  }
}

interface RawCartRow {
  quantity: number;
  selected_size: string | null;
  selected_color: string | null;
  products: {
    id: string;
    name: string;
    brand: string;
    price: number;
    discounted_price: number | null;
    description: string;
    stock: number;
    sizes: string[] | null;
    colors: string[] | null;
    categories: { name: string } | { name: string }[] | null;
    product_images: { image_url: string; sort_order: number }[] | null;
  } | null;
}

export async function fetchCartDb(userId: string): Promise<CartItem[]> {
  const { data, error } = await supabase
    .from('cart_items')
    .select(
      `
      quantity, selected_size, selected_color,
      products (
        id, name, brand, price, discounted_price, description, stock, sizes, colors,
        categories ( name ),
        product_images ( image_url, sort_order )
      )
    `
    )
    .eq('user_id', userId);

  if (error || !data) return [];

  const rows = data as unknown as RawCartRow[];
  const items: CartItem[] = [];

  for (const row of rows) {
    if (!row.products) continue;
    const p = row.products;
    const catObj = Array.isArray(p.categories) ? p.categories[0] : p.categories;
    const sortedImgs = [...(p.product_images ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order
    );

    const product: Product = {
      id: p.id,
      name: p.name,
      brand: p.brand || 'MANSHALA',
      category: (catObj?.name ?? 'Home Decor') as Exclude<
        ProductCategory,
        'All'
      >,
      price: Number(p.price),
      discountPrice:
        p.discounted_price !== null ? Number(p.discounted_price) : undefined,
      description: p.description,
      image: sortedImgs[0]?.image_url ?? '',
      stock: p.stock,
      sizes: p.sizes ?? [],
      colors: p.colors ?? [],
    };

    items.push({
      product,
      quantity: row.quantity,
      selectedSize: row.selected_size ?? undefined,
      selectedColor: row.selected_color ?? undefined,
    });
  }

  return items;
}

export async function saveCartSnapshot(
  userId: string,
  items: CartItem[]
): Promise<void> {
  await supabase.from('cart_items').delete().eq('user_id', userId);

  const dbRows = items
    .filter((item) => isDatabaseId(item.product.id))
    .map((item) => ({
      user_id: userId,
      product_id: item.product.id,
      quantity: item.quantity,
      selected_size: item.selectedSize ?? null,
      selected_color: item.selectedColor ?? null,
    }));

  if (dbRows.length > 0) {
    await supabase.from('cart_items').insert(dbRows);
  }
}

export async function placeOrder(
  shippingAddress: ShippingAddress,
  paymentMethod: PaymentMethod,
  items: CartItem[]
): Promise<{ order_id: string; order_number: string; total: number }> {
  const payloadItems = items.map((item) => ({
    product_id: item.product.id,
    quantity: item.quantity,
    selected_size: item.selectedSize ?? null,
    selected_color: item.selectedColor ?? null,
  }));

  const { data, error } = await supabase.rpc('place_order', {
    p_shipping_address: shippingAddress,
    p_payment_method: paymentMethod,
    p_items: payloadItems,
  });

  if (error || !data) {
    throw new Error(error?.message || 'Unable to place order.');
  }

  return data as { order_id: string; order_number: string; total: number };
}

export async function fetchMyOrders(userId: string): Promise<OrderRecord[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      id, order_number, shipping_address, subtotal, shipping_fee, total,
      payment_method, payment_status, order_status, created_at,
      order_items ( id, product_name, unit_price, quantity, selected_size, selected_color )
    `
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data as unknown as OrderRecord[];
}

export async function fetchAllOrdersAdmin(): Promise<OrderRecord[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      id, order_number, shipping_address, subtotal, shipping_fee, total,
      payment_method, payment_status, order_status, created_at,
      order_items ( id, product_name, unit_price, quantity, selected_size, selected_color )
    `
    )
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data as unknown as OrderRecord[];
}

export async function updateOrderStatusAdmin(
  orderId: string,
  orderStatus: string
): Promise<void> {
  const { error } = await supabase
    .from('orders')
    .update({
      order_status: orderStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId);

  if (error) {
    throw new Error(error.message);
  }
}