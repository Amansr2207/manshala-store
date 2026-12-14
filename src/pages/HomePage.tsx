import { ArrowRight } from 'lucide-react';
import type { PageView, Product, ProductCategory } from '../types/product';
import ProductCard from '../components/product/ProductCard';
import ProductImage from '../components/common/ProductImage';

interface HomePageProps {
  products: Product[];
  onNavigate: (page: PageView, category?: ProductCategory) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export default function HomePage({
  products,
  onNavigate,
  onSelectProduct,
  onAddToCart,
}: HomePageProps) {
  const featuredProducts = products.filter((product) => product.featured);

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6 py-4">
            <p className="text-xs font-medium uppercase tracking-widest text-stone-500">
              Curated Living · New Season
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-stone-900 leading-[1.12]">
              Your one stop destination for modernism.
            </h1>
            <p className="text-base text-stone-600 leading-relaxed max-w-md">
              Discover quiet architectural lighting, hand-thrown stoneware,
              breathable Belgian linen, and structured leather essentials made
              for daily life.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('shop', 'All')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 transition-colors cursor-pointer"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="px-4 py-3 text-sm font-medium text-stone-700 hover:text-stone-900 underline underline-offset-4 cursor-pointer"
              >
                Our Story
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="aspect-video lg:aspect-auto lg:h-full min-h-75 rounded-2xl overflow-hidden bg-stone-200 border border-stone-200/70">
              <ProductImage
                src="https://github.com/Amansr2207/manshala-store/blob/main/public/images/hero_manshala_modern_1795859543067.jpg"
                alt="MANSHALA sunlit concept store interior"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-stone-200/80">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
              Featured Objects
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
              Essential Modern Pieces
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('shop', 'All')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-800 hover:text-amber-800 cursor-pointer"
          >
            <span>View all {products.length} products</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {featuredProducts.slice(0, 4).map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelectProduct={onSelectProduct}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-stone-200/80">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-stone-900">
              Honest Materials
            </h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Every piece is crafted from enduring natural materials—matte
              stoneware, brushed brass, organic flax, and full-grain leather.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-stone-900">
              Cash on Delivery Ready
            </h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Shop with confidence and pay only when your order arrives safely at
              your doorstep.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-stone-900">
              14-Day Easy Returns
            </h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              If a piece does not fit your space or wardrobe, request a simple
              return within two weeks of delivery.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
