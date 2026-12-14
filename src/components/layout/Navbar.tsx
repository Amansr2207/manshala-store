import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { PageView, ProductCategory } from '../../types/product';
import { useAuth } from '../../context/AuthContext';

interface NavbarProps {
  currentPage: PageView;
  activeCategory: ProductCategory;
  cartCount: number;
  onNavigate: (page: PageView, category?: ProductCategory) => void;
  onOpenCart: () => void;
}

export default function Navbar({
  currentPage,
  activeCategory,
  cartCount,
  onNavigate,
  onOpenCart,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAdmin } = useAuth();

  const handleLinkClick = (page: PageView, category: ProductCategory = 'All') => {
    onNavigate(page, category);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          MANSHALA
        </button>

        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('home')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-stone-900 ${
              currentPage === 'home' ? 'text-stone-900 underline underline-offset-8' : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('shop', 'All')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-stone-900 ${
              currentPage === 'shop' && activeCategory === 'All'
                ? 'text-stone-900 underline underline-offset-8'
                : ''
            }`}
          >
            Shop All
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('shop', 'Home Decor')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-stone-900 ${
              currentPage === 'shop' && activeCategory === 'Home Decor'
                ? 'text-stone-900 underline underline-offset-8'
                : ''
            }`}
          >
            Home Decor
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('shop', 'Apparel')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-stone-900 ${
              currentPage === 'shop' && activeCategory === 'Apparel'
                ? 'text-stone-900 underline underline-offset-8'
                : ''
            }`}
          >
            Apparel
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('about')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-stone-900 ${
              currentPage === 'about' ? 'text-stone-900 underline underline-offset-8' : ''
            }`}
          >
            About
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleLinkClick('admin')}
              className="hidden sm:inline-flex px-3 py-2 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admin
            </button>
          )}

          <button
            type="button"
            onClick={() => handleLinkClick(user ? 'account' : 'login')}
            className="px-3.5 py-2 text-xs sm:text-sm font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-10"
          >
            {user ? 'Account' : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-stone-900 rounded-lg hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer min-h-10"
          >
            Bag ({cartCount})
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg text-stone-700 hover:bg-stone-200/60 transition-colors min-h-11 min-w-11 flex items-center justify-center cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-1"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('home')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('shop', 'All')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100"
          >
            Shop All
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('shop', 'Home Decor')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100"
          >
            Home Decor
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('shop', 'Apparel')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100"
          >
            Apparel
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('about')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick(user ? 'account' : 'login')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100"
          >
            {user ? 'My Account' : 'Sign In'}
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleLinkClick('admin')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-amber-800 hover:bg-amber-50"
            >
              Admin Dashboard
            </button>
          )}
        </nav>
      )}
    </header>
  );
}