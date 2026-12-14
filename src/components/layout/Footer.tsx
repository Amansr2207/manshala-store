import type { PageView, ProductCategory } from '../../types/product';

interface FooterProps {
  onNavigate: (page: PageView, category?: ProductCategory) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-stone-200 bg-white mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-stone-900">
              MANSHALA
            </h2>
            <p className="text-sm text-stone-600 max-w-xs leading-relaxed">
              Your one stop destination for modernism. Curated objects,
              lighting, and natural textiles crafted for calm everyday living.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Collections
            </h3>
            <ul className="space-y-2 text-sm text-stone-700">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('shop', 'Home Decor')}
                  className="hover:text-stone-900 hover:underline underline-offset-4 cursor-pointer"
                >
                  Home Decor
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('shop', 'Lighting')}
                  className="hover:text-stone-900 hover:underline underline-offset-4 cursor-pointer"
                >
                  Architectural Lighting
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('shop', 'Apparel')}
                  className="hover:text-stone-900 hover:underline underline-offset-4 cursor-pointer"
                >
                  Organic Linen Apparel
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('shop', 'Accessories')}
                  className="hover:text-stone-900 hover:underline underline-offset-4 cursor-pointer"
                >
                  Leather & Studio Goods
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Store Information
            </h3>
            <ul className="space-y-2 text-sm text-stone-700">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-stone-900 hover:underline underline-offset-4 cursor-pointer"
                >
                  About MANSHALA
                </button>
              </li>
              <li className="text-stone-500">
                Cash on Delivery available across India
              </li>
              <li className="text-stone-500">
                14-day hassle-free returns on unused items
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-stone-200/80 mt-10 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-500">
          <p>&copy; {new Date().getFullYear()} MANSHALA. All rights reserved.</p>
          <p>Sample catalog preview — Phase 3 Storefront</p>
        </div>
      </div>
    </footer>
  );
}