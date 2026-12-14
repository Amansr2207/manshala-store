import type { ProductCategory, ProductStatus } from '../types/product';

export interface ParsedCsvRow {
  name: string;
  description: string;
  category: string;
  price: number;
  discountedPrice: number | null;
  stock: number;
  brand: string;
  sizes: string[];
  colors: string[];
  tags: string[];
  imageUrl: string;
  status: ProductStatus;
  featured: boolean;
}

export interface CsvParseResult {
  validRows: ParsedCsvRow[];
  errors: string[];
  totalRows: number;
}

// Modular interface: future official marketplace APIs implement this contract
export interface MarketplaceConnector {
  id: string;
  name: string;
  supportsAutoSync: boolean;
  fetchDraftFromUrl: (url: string) => Promise<{
    allowed: boolean;
    message: string;
    suggestedName?: string;
    suggestedBrand?: string;
  }>;
}

export const SAMPLE_CSV_TEMPLATE = [
  'name,description,category,price,discounted_price,stock,brand,sizes,colors,tags,image_url,status,featured',
  '"Fluted Stoneware Planter","Matte speckled ceramic planter with drainage saucer for indoor shelves.","Home Decor",1899,1599,18,"MANSHALA Atelier","","Warm Sand|Stone Grey","ceramic|planter|minimal","",draft,false',
  '"Woven Linen Cushion Set","Pair of 100% European flax cushion covers with hidden brass zippers.","Home Decor",2499,,25,"Nordic Form","16x16 in|18x18 in","Oatmeal|Terracotta","linen|cushion|living","",draft,true',
].join('\n');

export function downloadSampleCsv() {
  const blob = new Blob([SAMPLE_CSV_TEMPLATE], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'manshala-product-template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function sanitizeImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/images/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function parseProductsCsv(csvText: string): CsvParseResult {
  const normalized = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) {
    return { validRows: [], errors: ['The CSV file is empty.'], totalRows: 0 };
  }

  const lines = normalized.split('\n').filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      validRows: [],
      errors: ['CSV must include a header row and at least 1 product row.'],
      totalRows: 0,
    };
  }

  const headers = splitCsvLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/\s+/g, '_')
  );
  const colIndex = (aliases: string[]) =>
    headers.findIndex((h) => aliases.includes(h));

  const idxName = colIndex(['name', 'title', 'product_name']);
  const idxDesc = colIndex(['description', 'desc', 'details']);
  const idxCat = colIndex(['category', 'category_name']);
  const idxPrice = colIndex(['price', 'mrp']);
  const idxDiscount = colIndex(['discounted_price', 'sale_price', 'offer_price']);
  const idxStock = colIndex(['stock', 'quantity', 'qty', 'inventory']);
  const idxBrand = colIndex(['brand', 'vendor']);
  const idxSizes = colIndex(['sizes', 'size']);
  const idxColors = colIndex(['colors', 'color']);
  const idxTags = colIndex(['tags', 'keywords']);
  const idxImage = colIndex(['image_url', 'image', 'photo']);
  const idxStatus = colIndex(['status']);
  const idxFeatured = colIndex(['featured']);

  if (idxName === -1 || idxPrice === -1) {
    return {
      validRows: [],
      errors: [
        'CSV headers must include "name" and "price". Download the sample template to verify column names.',
      ],
      totalRows: lines.length - 1,
    };
  }

  const validRows: ParsedCsvRow[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const rowNum = i + 1;
    const cols = splitCsvLine(lines[i]);
    const name = (cols[idxName] || '').trim();
    const rawPrice = (cols[idxPrice] || '').replace(/[^0-9.]/g, '');
    const price = Number(rawPrice);

    if (!name) {
      errors.push(`Row ${rowNum}: Missing product name.`);
      continue;
    }
    if (!Number.isFinite(price) || price <= 0) {
      errors.push(`Row ${rowNum} ("${name}"): Price must be greater than 0.`);
      continue;
    }

    const rawDiscount =
      idxDiscount >= 0 ? (cols[idxDiscount] || '').replace(/[^0-9.]/g, '') : '';
    const parsedDiscount = rawDiscount ? Number(rawDiscount) : null;
    const discountedPrice =
      parsedDiscount !== null &&
      Number.isFinite(parsedDiscount) &&
      parsedDiscount > 0 &&
      parsedDiscount < price
        ? parsedDiscount
        : null;

    const rawStock =
      idxStock >= 0 ? Number((cols[idxStock] || '').replace(/[^0-9]/g, '')) : 10;
    const stock = Number.isFinite(rawStock) && rawStock >= 0 ? rawStock : 10;

    const splitPipe = (idx: number) =>
      idx >= 0 && cols[idx]
        ? cols[idx]
            .split('|')
            .map((v) => v.trim())
            .filter(Boolean)
        : [];

    const rawStatus =
      idxStatus >= 0 ? (cols[idxStatus] || '').toLowerCase() : 'draft';
    const status: ProductStatus =
      rawStatus === 'published' ? 'published' : 'draft';
    const featured =
      idxFeatured >= 0
        ? ['true', 'yes', '1'].includes((cols[idxFeatured] || '').toLowerCase())
        : false;

    validRows.push({
      name,
      description:
        (idxDesc >= 0 ? cols[idxDesc] : '') ||
        `${name} — imported via CSV catalog.`,
      category: ((idxCat >= 0 ? cols[idxCat] : '') ||
        'Home Decor') as Exclude<ProductCategory, 'All'>,
      price,
      discountedPrice,
      stock,
      brand: (idxBrand >= 0 ? cols[idxBrand] : '') || 'MANSHALA Curated',
      sizes: splitPipe(idxSizes),
      colors: splitPipe(idxColors),
      tags: splitPipe(idxTags),
      imageUrl: idxImage >= 0 ? sanitizeImageUrl(cols[idxImage] || '') : '',
      status,
      featured,
    });
  }

  return { validRows, errors, totalRows: lines.length - 1 };
}

export const defaultUrlConnector: MarketplaceConnector = {
  id: 'manual-url-review',
  name: 'Permitted URL & Manual Review',
  supportsAutoSync: false,
  async fetchDraftFromUrl(rawUrl: string) {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl.trim());
    } catch {
      return {
        allowed: false,
        message: 'Please enter a valid http:// or https:// URL.',
      };
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        allowed: false,
        message: 'Only http:// and https:// URLs are permitted.',
      };
    }

    const host = parsed.hostname.toLowerCase();
    if (host.includes('meesho.com')) {
      return {
        allowed: false,
        message:
          'Meesho does not offer a public API and restricts automated scraping. Export your catalog CSV from the Meesho Supplier Panel and use CSV Bulk Import above, or fill in the review form below manually.',
      };
    }

    // Extract a clean readable name guess from the URL path without scraping
    const lastSegment = parsed.pathname
      .split('/')
      .filter(Boolean)
      .pop()
      ?.replace(/[-_]+/g, ' ')
      .replace(/\.[a-z0-9]+$/i, '');

    return {
      allowed: true,
      message:
        'Browsers block silent cross-site scraping (CORS). Pre-filled basic details from your link — please review, paste your approved image URL, and save as Draft or Published.',
      suggestedName: lastSegment
        ? lastSegment.charAt(0).toUpperCase() + lastSegment.slice(1)
        : '',
      suggestedBrand: host.replace(/^www\./, ''),
    };
  },
};