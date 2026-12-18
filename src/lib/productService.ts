import { supabase } from './supabaseClient';
import type {
  CategoryRecord,
  Product,
  ProductCategory,
  ProductStatus,
} from '../types/product';

interface RawProductRow {
  id: string;
  name: string;
  description: string;
  category_id: string | null;
  price: number;
  discounted_price: number | null;
  stock: number;
  sizes: string[] | null;
  colors: string[] | null;
  brand: string;
  tags: string[] | null;
  status: ProductStatus;
  featured: boolean;
  is_demo: boolean;
  categories: { name: string } | { name: string }[] | null;
  product_images: { image_url: string; sort_order: number }[] | null;
}

const VALID_CATEGORIES: Exclude<ProductCategory, 'All'>[] = [
  'Home Decor',
  'Lighting',
  'Apparel',
  'Accessories',
];

function mapRowToProduct(row: RawProductRow): Product {
  const catObj = Array.isArray(row.categories)
    ? row.categories[0]
    : row.categories;
  const rawCategory = catObj?.name ?? 'Home Decor';
  const category = VALID_CATEGORIES.includes(
    rawCategory as Exclude<ProductCategory, 'All'>
  )
    ? (rawCategory as Exclude<ProductCategory, 'All'>)
    : 'Home Decor';

  const sortedImages = [...(row.product_images ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => img.image_url);

  return {
    id: row.id,
    name: row.name,
    brand: row.brand || 'MANSHALA',
    category,
    categoryId: row.category_id ?? undefined,
    price: Number(row.price),
    discountPrice:
      row.discounted_price !== null ? Number(row.discounted_price) : undefined,
    description: row.description,
    image: sortedImages[0] ?? '',
    images: sortedImages,
    stock: row.stock,
    sizes: row.sizes ?? [],
    colors: row.colors ?? [],
    tags: row.tags ?? [],
    status: row.status,
    featured: row.featured,
    isDemo: row.is_demo,
  };
}

export async function fetchCategories(): Promise<CategoryRecord[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug')
    .order('name');

  if (error || !data) return [];
  return data as CategoryRecord[];
}

export async function fetchStoreProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select(
      `
      id, name, description, category_id, price, discounted_price,
      stock, sizes, colors, brand, tags, status, featured, is_demo,
      categories ( name ),
      product_images ( image_url, sort_order )
    `
    )
    .eq('status', 'published')
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return (data as unknown as RawProductRow[]).map(mapRowToProduct);
}

export async function fetchAllProductsAdmin(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select(
      `
      id, name, description, category_id, price, discounted_price,
      stock, sizes, colors, brand, tags, status, featured, is_demo,
      categories ( name ),
      product_images ( image_url, sort_order )
    `
    )
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return (data as unknown as RawProductRow[]).map(mapRowToProduct);
}

export async function uploadProductImages(
  files: File[],
  userId: string
): Promise<string[]> {
  const uploadedUrls: string[] = [];

  for (const file of files) {
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
    const filePath = `${userId}/${Date.now()}-${cleanName}`;

    const { error: uploadError } = await supabase.storage
      .from('product-images')
      .upload(filePath, file, { upsert: false });

    if (uploadError) {
      throw new Error(`Image upload failed: ${uploadError.message}`);
    }

    const { data } = supabase.storage
      .from('product-images')
      .getPublicUrl(filePath);

    uploadedUrls.push(data.publicUrl);
  }

  return uploadedUrls;
}

export interface NewProductInput {
  name: string;
  description: string;
  categoryId: string;
  price: number;
  discountedPrice: number | null;
  stock: number;
  sizes: string[];
  colors: string[];
  brand: string;
  tags: string[];
  status: ProductStatus;
  featured: boolean;
  imageUrls: string[];
}

export async function createProductInDb(
  input: NewProductInput
): Promise<void> {
  const baseSlug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const uniqueSlug = `${baseSlug || 'product'}-${Date.now().toString(36)}`;

  const { data: created, error: insertError } = await supabase
    .from('products')
    .insert({
      name: input.name,
      slug: uniqueSlug,
      description: input.description,
      category_id: input.categoryId || null,
      price: input.price,
      discounted_price: input.discountedPrice,
      stock: input.stock,
      sizes: input.sizes,
      colors: input.colors,
      brand: input.brand,
      tags: input.tags,
      status: input.status,
      featured: input.featured,
      is_demo: false,
      source_type: 'manual',
    })
    .select('id')
    .single();

  if (insertError || !created) {
    throw new Error(insertError?.message || 'Failed to save product.');
  }

  if (input.imageUrls.length > 0) {
    const imageRows = input.imageUrls.map((url, index) => ({
      product_id: created.id,
      image_url: url,
      sort_order: index,
    }));

    const { error: imgError } = await supabase
      .from('product_images')
      .insert(imageRows);

    if (imgError) {
      throw new Error(imgError.message);
    }
  }
}

export async function updateProductInDb(
  productId: string,
  input: NewProductInput
): Promise<void> {
  const { error: updateError } = await supabase
    .from('products')
    .update({
      name: input.name,
      description: input.description,
      category_id: input.categoryId || null,
      price: input.price,
      discounted_price: input.discountedPrice,
      stock: input.stock,
      sizes: input.sizes,
      colors: input.colors,
      brand: input.brand,
      tags: input.tags,
      status: input.status,
      featured: input.featured,
      updated_at: new Date().toISOString(),
    })
    .eq('id', productId);

  if (updateError) {
    throw new Error(updateError.message);
  }

  // Replace image list cleanly with the current kept + newly uploaded URLs
  const { error: deleteImgError } = await supabase
    .from('product_images')
    .delete()
    .eq('product_id', productId);

  if (deleteImgError) {
    throw new Error(deleteImgError.message);
  }

  if (input.imageUrls.length > 0) {
    const imageRows = input.imageUrls.map((url, index) => ({
      product_id: productId,
      image_url: url,
      sort_order: index,
    }));

    const { error: imgError } = await supabase
      .from('product_images')
      .insert(imageRows);

    if (imgError) {
      throw new Error(imgError.message);
    }
  }
}

export async function toggleProductStatus(
  productId: string,
  nextStatus: ProductStatus
): Promise<void> {
  const { error } = await supabase
    .from('products')
    .update({
      status: nextStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', productId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function updateProductStock(
  productId: string,
  nextStock: number
): Promise<void> {
  const { error } = await supabase
    .from('products')
    .update({
      stock: Math.max(0, nextStock),
      updated_at: new Date().toISOString(),
    })
    .eq('id', productId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteProductInDb(productId: string): Promise<void> {
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', productId);

  if (error) {
    throw new Error(error.message);
  }
}
