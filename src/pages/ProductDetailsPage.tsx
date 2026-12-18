import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
} from 'lucide-react';
import type { Product } from '../types/product';
import ProductImage from '../components/common/ProductImage';
import { getDynamicPricing } from '../utils/pricing';

interface ProductDetailsPageProps {
  product: Product;
  isWishlisted: boolean;
  onBackToShop: () => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    selectedSize?: string,
    selectedColor?: string
  ) => void;
  onToggleWishlist: (productId: string) => void;
}

export default function ProductDetailsPage({
  product,
  isWishlisted,
  onBackToShop,
  onAddToCart,
  onToggleWishlist,
}: ProductDetailsPageProps) {
  const galleryImages =
    product.images && product.images.length > 0
      ? product.images
      : product.image
        ? [product.image]
        : [];

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string | undefined>(
    product.sizes?.[0]
  );
  const [selectedColor, setSelectedColor] = useState<string | undefined>(
    product.colors?.[0]
  );
  const [justAdded, setJustAdded] = useState(false);

  const pricing = getDynamicPricing(product, quantity, selectedSize);
  const activePrice = pricing.unitPrice;
  const hasDiscount = pricing.hasDiscount;

  const handleAdd = () => {
    onAddToCart(product, quantity, selectedSize, selectedColor);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  const handlePrevImage = () => {
    setActiveImageIndex((prev) =>
      prev === 0 ? galleryImages.length - 1 : prev - 1
    );
  };

  const handleNextImage = () => {
    setActiveImageIndex((prev) =>
      prev === galleryImages.length - 1 ? 0 : prev + 1
    );
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={onBackToShop}
        className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-900 mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Catalog</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Sticky Multi-Image Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-stone-100 border border-stone-200/80">
            <ProductImage
              src={galleryImages[activeImageIndex] ?? ''}
              alt={`${product.name} photo ${activeImageIndex + 1}`}
              className="w-full h-full object-cover"
            />

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevImage}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 text-stone-800 shadow-sm hover:bg-white cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextImage}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 text-stone-800 shadow-sm hover:bg-white cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {galleryImages.map((imgUrl, index) => (
                <button
                  key={`${imgUrl}-${index}`}
                  type="button"
                  onClick={() => setActiveImageIndex(index)}
                  className={`aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-stone-100 ${
                    activeImageIndex === index
                      ? 'border-stone-900'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <ProductImage
                    src={imgUrl}
                    alt={`${product.name} thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Purchase Box */}
        <div className="lg:col-span-5 space-y-6 bg-white border border-stone-200/80 rounded-2xl p-6 sm:p-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-stone-500">
              <span className="uppercase tracking-wider">{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </span>
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3 pt-1 tabular-nums">
              <span className="text-2xl font-semibold text-stone-900">
                ₹{activePrice.toLocaleString('en-IN')}
              </span>
              {hasDiscount && (
                <span className="text-base text-stone-400 line-through">
                  ₹{pricing.basePrice.toLocaleString('en-IN')}
                </span>
              )}
            </div>
            {pricing.bulkApplied ? (
              <p className="text-xs font-medium text-emerald-700">
                {pricing.bulkPercentOff}% bulk savings applied ({quantity} items ·
                Total ₹{pricing.totalPrice.toLocaleString('en-IN')})
              </p>
            ) : product.bulkDiscount ? (
              <p className="text-xs text-stone-500">
                Buy {product.bulkDiscount.minQty}+ to get{' '}
                {product.bulkDiscount.percentOff}% off
              </p>
            ) : null}
          </div>

          <p className="text-sm text-stone-600 leading-relaxed border-t border-stone-100 pt-5">
            {product.description}
          </p>

          {product.sizes && product.sizes.length > 0 && (
            <div className="space-y-2.5">
              <span className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
                Size: {selectedSize}
              </span>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-[44px] px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      selectedSize === size
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.colors && product.colors.length > 0 && (
            <div className="space-y-2.5">
              <span className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
                Finish / Color: {selectedColor}
              </span>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      selectedColor === color
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-stone-200 rounded-lg bg-stone-50">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 text-stone-700 hover:bg-stone-200/60 rounded-l-lg cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(product.stock, q + 1))
                  }
                  aria-label="Increase quantity"
                  className="p-3 text-stone-700 hover:bg-stone-200/60 rounded-r-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={product.stock === 0}
                className="flex-1 py-3 px-5 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
              >
                {justAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Bag</span>
                  </>
                ) : (
                  <span>Add to Bag</span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              className={`w-full py-2.5 px-4 border rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                isWishlisted
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Heart
                className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600 text-rose-600' : ''}`}
              />
              <span>
                {isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
              </span>
            </button>
          </div>

          <p className="text-xs text-stone-500 pt-2 border-t border-stone-100">
            Free standard shipping and Cash on Delivery eligible.
          </p>
        </div>
      </div>
    </section>
  );
}
