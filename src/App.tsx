import { useCallback, useEffect, useState } from 'react';
import { SAMPLE_PRODUCTS } from './data/sampleProducts';
import type {
  CartItem,
  PageView,
  Product,
  ProductCategory,
} from './types/product';
import { useAuth } from './context/AuthContext';
import { fetchStoreProducts } from './lib/productService';
import {
  fetchCartDb,
  fetchWishlistIds,
  saveCartSnapshot,
  toggleWishlistDb,
} from './lib/orderService';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import CartDrawer from './components/cart/CartDrawer';
import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import ProductDetailsPage from './pages/ProductDetailsPage';
import AboutPage from './pages/AboutPage';
import AuthPage from './pages/AuthPage';
import AccountPage from './pages/AccountPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import CheckoutPage from './pages/CheckoutPage';

export default function App() {
  const { user, loading, isRecoveryMode } = useAuth();
  const [currentPage, setCurrentPage] = useState<PageView>('home');
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('All');
  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product>(
    SAMPLE_PRODUCTS[0]
  );
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const loadProducts = useCallback(async () => {
    const liveProducts = await fetchStoreProducts();
    setDbProducts(liveProducts);
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Load saved Cart and Wishlist whenever a user signs in
  useEffect(() => {
    if (!user) {
      setWishlistIds([]);
      return;
    }
    fetchWishlistIds(user.id).then(setWishlistIds);
    fetchCartDb(user.id).then((savedCart) => {
      if (savedCart.length > 0) {
        setCartItems(savedCart);
      }
    });
  }, [user]);

  useEffect(() => {
    if (isRecoveryMode) {
      setCurrentPage('login');
    }
  }, [isRecoveryMode]);

  const storeProducts = dbProducts.length > 0 ? dbProducts : SAMPLE_PRODUCTS;

  const totalCartCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const handleNavigate = (page: PageView, category: ProductCategory = 'All') => {
    setCurrentPage(page);
    setActiveCategory(category);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setCurrentPage('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (
    product: Product,
    quantity = 1,
    selectedSize?: string,
    selectedColor?: string
  ) => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          item.product.id === product.id &&
          item.selectedSize === selectedSize &&
          item.selectedColor === selectedColor
      );

      let next: CartItem[];
      if (existingIndex >= 0) {
        next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: next[existingIndex].quantity + quantity,
        };
      } else {
        next = [...prev, { product, quantity, selectedSize, selectedColor }];
      }

      if (user) saveCartSnapshot(user.id, next);
      return next;
    });
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (
    productId: string,
    delta: number,
    selectedSize?: string,
    selectedColor?: string
  ) => {
    setCartItems((prev) => {
      const next = prev
        .map((item) =>
          item.product.id === productId &&
          item.selectedSize === selectedSize &&
          item.selectedColor === selectedColor
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0);

      if (user) saveCartSnapshot(user.id, next);
      return next;
    });
  };

  const handleRemoveCartItem = (
    productId: string,
    selectedSize?: string,
    selectedColor?: string
  ) => {
    setCartItems((prev) => {
      const next = prev.filter(
        (item) =>
          !(
            item.product.id === productId &&
            item.selectedSize === selectedSize &&
            item.selectedColor === selectedColor
          )
      );
      if (user) saveCartSnapshot(user.id, next);
      return next;
    });
  };

  const handleToggleWishlist = async (productId: string) => {
    const currentlySaved = wishlistIds.includes(productId);
    setWishlistIds((prev) =>
      currentlySaved
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
    if (user) {
      await toggleWishlistDb(user.id, productId, currentlySaved);
    }
  };

  const handleOrderComplete = async () => {
    setCartItems([]);
    await loadProducts();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-stone-900">
      <Navbar
        currentPage={currentPage}
        activeCategory={activeCategory}
        cartCount={totalCartCount}
        onNavigate={handleNavigate}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            products={storeProducts}
            onNavigate={handleNavigate}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(product) => handleAddToCart(product, 1)}
          />
        )}

        {currentPage === 'shop' && (
          <ShopPage
            products={storeProducts}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(product) => handleAddToCart(product, 1)}
          />
        )}

        {currentPage === 'product' && (
          <ProductDetailsPage
            key={selectedProduct.id}
            product={selectedProduct}
            isWishlisted={wishlistIds.includes(selectedProduct.id)}
            onBackToShop={() => handleNavigate('shop', activeCategory)}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {currentPage === 'about' && (
          <AboutPage onNavigate={handleNavigate} />
        )}

        {currentPage === 'login' && (
          <AuthPage onSuccess={() => handleNavigate('account')} />
        )}

        {currentPage === 'account' &&
          (!loading && !user ? (
            <AuthPage onSuccess={() => handleNavigate('account')} />
          ) : (
            <AccountPage
              wishlistProducts={storeProducts.filter((p) =>
                wishlistIds.includes(p.id)
              )}
              onNavigate={handleNavigate}
              onSelectProduct={handleSelectProduct}
              onRemoveWishlist={handleToggleWishlist}
            />
          ))}

        {currentPage === 'admin' && (
          <AdminDashboardPage
            onNavigate={handleNavigate}
            onProductsChanged={loadProducts}
          />
        )}

        {currentPage === 'checkout' && (
          <CheckoutPage
            items={cartItems}
            onNavigate={handleNavigate}
            onOrderComplete={handleOrderComplete}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={() => handleNavigate('checkout')}
      />
    </div>
  );
}