import type { Product } from '../../types/product';
import ProductImage from '../common/ProductImage';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export default function ProductCard({
  product,
  onSelectProduct,
  onAddToCart,
}: ProductCardProps) {
  const activePrice = product.discountPrice ?? product.price;
  const hasDiscount =
    product.discountPrice !== undefined && product.discountPrice < product.price;

  return (
    <article className="group bg-white border border-stone-200/80 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => onSelectProduct(product)}
        className="relative aspect-4/3 w-full bg-stone-100 overflow-hidden text-left cursor-pointer"
      >
        <ProductImage
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <span className="uppercase tracking-wider">{product.category}</span>
            <span aria-hidden="true">·</span>
            <span>{product.stock > 0 ? 'In Stock' : 'Sold Out'}</span>
          </div>

          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="block text-left cursor-pointer"
          >
            <h3 className="text-base font-semibold text-stone-900 group-hover:text-amber-800 transition-colors">
              {product.name}
            </h3>
          </button>

          <p className="text-xs text-stone-500">{product.brand}</p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-stone-100">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-stone-900">
              ₹{activePrice.toLocaleString('en-IN')}
            </span>
            {hasDiscount && (
              <span className="text-xs text-stone-400 line-through">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onAddToCart(product)}
            disabled={product.stock === 0}
            className="px-3.5 py-2 text-xs font-medium text-stone-900 bg-stone-100 hover:bg-stone-900 hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          >
            Add to Bag
          </button>
        </div>
      </div>
    </article>
  );
}