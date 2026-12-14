import { supabase } from './supabaseClient';
import { SAMPLE_PRODUCTS } from '../data/sampleProducts';
import type { ParsedCsvRow } from './importUtils';
import type { CategoryRecord } from '../types/product';

export interface ImportSummary {
  totalRows: number;
  importedCount: number;
  skippedDuplicates: number;
  errors: string[];
}

export async function importCsvRowsToDb(
  rows: ParsedCsvRow[],
  parseErrors: string[],
  categories: CategoryRecord[],
  existingProductNames: string[]
): Promise<ImportSummary> {
  const seenNames = new Set(existingProductNames.map((n) => n.toLowerCase().trim()));
  const runtimeErrors = [...parseErrors];
  let importedCount = 0;
  let skippedDuplicates = 0;

  for (const row of rows) {
    const normalizedName = row.name.toLowerCase().trim();
    if (seenNames.has(normalizedName)) {
      skippedDuplicates++;
      runtimeErrors.push(`Skipped duplicate product: "${row.name}" already exists.`);
      continue;
    }

    const matchedCategory = categories.find(
      (c) => c.name.toLowerCase() === row.category.toLowerCase()
    );
    const categoryId = matchedCategory?.id ?? categories[0]?.id ?? null;

    const baseSlug = row.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const uniqueSlug = `${baseSlug || 'item'}-${Date.now().toString(36)}-${importedCount}`;

    const { data: created, error } = await supabase
      .from('products')
      .insert({
        name: row.name,
        slug: uniqueSlug,
        description: row.description,
        category_id: categoryId,
        price: row.price,
        discounted_price: row.discountedPrice,
        stock: row.stock,
        sizes: row.sizes,
        colors: row.colors,
        brand: row.brand,
        tags: row.tags,
        status: row.status,
        featured: row.featured,
        is_demo: false,
        source_type: 'csv_import',
      })
      .select('id')
      .single();

    if (error || !created) {
      runtimeErrors.push(`Failed "${row.name}": ${error?.message || 'Database error'}`);
      continue;
    }

    if (row.imageUrl) {
      await supabase.from('product_images').insert({
        product_id: created.id,
        image_url: row.imageUrl,
        sort_order: 0,
      });
    }

    seenNames.add(normalizedName);
    importedCount++;
  }

  const totalRows = rows.length + parseErrors.length;
  await supabase.from('product_imports').insert({
    source: 'csv_upload',
    total_rows: totalRows,
    imported_count: importedCount,
    failed_count: runtimeErrors.length,
    errors: runtimeErrors,
  });

  return {
    totalRows,
    importedCount,
    skippedDuplicates,
    errors: runtimeErrors,
  };
}

export async function seedDemoProductsToDb(
  categories: CategoryRecord[],
  existingProductNames: string[]
): Promise<number> {
  const seenNames = new Set(existingProductNames.map((n) => n.toLowerCase().trim()));
  let added = 0;

  for (const sample of SAMPLE_PRODUCTS) {
    if (seenNames.has(sample.name.toLowerCase().trim())) continue;

    const matchedCat = categories.find(
      (c) => c.name.toLowerCase() === sample.category.toLowerCase()
    );
    const uniqueSlug = `demo-${sample.id}-${Date.now().toString(36)}`;

    const { data: created, error } = await supabase
      .from('products')
      .insert({
        name: sample.name,
        slug: uniqueSlug,
        description: sample.description,
        category_id: matchedCat?.id ?? categories[0]?.id ?? null,
        price: sample.price,
        discounted_price: sample.discountPrice ?? null,
        stock: sample.stock,
        sizes: sample.sizes ?? [],
        colors: sample.colors ?? [],
        brand: sample.brand,
        tags: ['demo'],
        status: 'published',
        featured: Boolean(sample.featured),
        is_demo: true,
        source_type: 'demo_seed',
      })
      .select('id')
      .single();

    if (!error && created && sample.image) {
      await supabase.from('product_images').insert({
        product_id: created.id,
        image_url: sample.image,
        sort_order: 0,
      });
      added++;
    }
  }

  return added;
}

export async function clearDemoProductsFromDb(): Promise<void> {
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('is_demo', true);

  if (error) {
    throw new Error(error.message);
  }
}