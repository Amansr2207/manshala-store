import { useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Product, ProductCategory } from '../types/product';
import ProductCard from '../components/product/ProductCard';

interface ShopPageProps {
  products: Product[];
  activeCategory: ProductCategory;
  onCategoryChange: (category: ProductCategory) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

const CATEGORIES: ProductCategory[] = [
  'All',
  'Home Decor',
  'Lighting',
  'Apparel',
  'Accessories',
  'Electronics',
  'Keychain'
  'Gadget',
];

export default function ShopPage({
  products,
  activeCategory,
  onCategoryChange,
  onSelectProduct,
  onAddToCart,
}: ShopPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>(
    'featured'
  );

  const filteredProducts = products
    .filter((product) => {
      const matchesCategory =
        activeCategory === 'All' || product.category === activeCategory;
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        query === '' ||
        product.name.toLowerCase().includes(query) ||
        product.brand.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      const priceA = a.discountPrice ?? a.price;
      const priceB = b.discountPrice ?? b.price;
      if (sortBy === 'price-asc') return priceA - priceB;
      if (sortBy === 'price-desc') return priceB - priceA;
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2 border-b border-stone-200 pb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
          MANSHALA Catalog
        </p>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900">
            {activeCategory === 'All' ? 'All Products' : activeCategory}
          </h1>
          <p className="text-sm text-stone-500 tabular-nums">
            Showing {filteredProducts.length} of {products.length} items
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Product Categories"
          className="flex flex-wrap items-center gap-1.5 p-1 bg-stone-200/60 rounded-lg w-fit"
        >
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={activeCategory === category}
              onClick={() => onCategoryChange(category)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeCategory === category
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search products or brands..."
              aria-label="Search products"
              className="w-full sm:w-64 pl-9 pr-8 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(event) =>
              setSortBy(
                event.target.value as 'featured' | 'price-asc' | 'price-desc'
              )
            }
            aria-label="Sort products"
            className="px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg text-stone-700 focus:outline-none focus:border-stone-900 cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-medium text-stone-900">
            No products matched your search
          </p>
          <p className="text-sm text-stone-500">
            Try clearing your search words or switching back to All categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              onCategoryChange('All');
            }}
            className="mt-2 px-4 py-2 text-xs font-medium bg-stone-900 text-white rounded-lg hover:bg-stone-800 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelectProduct={onSelectProduct}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </section>
  );
}
