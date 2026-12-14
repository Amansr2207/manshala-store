import type { PageView, ProductCategory } from '../types/product';

interface AboutPageProps {
  onNavigate: (page: PageView, category?: ProductCategory) => void;
}

export default function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
          About MANSHALA
        </p>
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-stone-900">
          Thoughtful objects for modern living.
        </h1>
      </div>

      <div className="bg-white border border-stone-200/80 rounded-2xl p-8 space-y-5 text-base text-stone-600 leading-relaxed">
        <p>
          MANSHALA was created with a simple belief: everyday spaces feel calmer
          when the objects around us are intentional, durable, and honest in
          their materials.
        </p>
        <p>
          From matte stoneware ceramics and warm brass lighting to breathable
          European linen and structured leather carryalls, every item in our
          catalog is selected for timeless utility rather than fleeting trends.
        </p>
        <div className="pt-4">
          <button
            type="button"
            onClick={() => onNavigate('shop', 'All')}
            className="px-5 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 transition-colors cursor-pointer"
          >
            Browse the Collection
          </button>
        </div>
      </div>
    </section>
  );
}