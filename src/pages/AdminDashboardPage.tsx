import { useCallback, useEffect, useState } from 'react';
import {
  Lock,
  Minus,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  deleteProductInDb,
  fetchAllProductsAdmin,
  fetchCategories,
  toggleProductStatus,
  updateProductStock,
} from '../lib/productService';
import {
  fetchAllOrdersAdmin,
  updateOrderStatusAdmin,
} from '../lib/orderService';
import ProductUploader from '../components/admin/ProductUploader';
import ProductImporter from '../components/admin/ProductImporter';
import ProductImage from '../components/common/ProductImage';
import type {
  CategoryRecord,
  OrderRecord,
  PageView,
  Product,
} from '../types/product';


interface AdminDashboardPageProps {
  onNavigate: (page: PageView) => void;
  onProductsChanged: () => Promise<void>;
}

type AdminTab = 'products' | 'orders' | 'import';

export default function AdminDashboardPage({
  onNavigate,
  onProductsChanged,
}: AdminDashboardPageProps) {
  const { user, isAdmin, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminOrders, setAdminOrders] = useState<OrderRecord[]>([]);
  const [showForm, setShowForm] = useState(true);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const refreshAdminData = useCallback(async () => {
    const [cats, prods, orders] = await Promise.all([
      fetchCategories(),
      fetchAllProductsAdmin(),
      fetchAllOrdersAdmin(),
    ]);
    setCategories(cats);
    setAdminProducts(prods);
    setAdminOrders(orders);
  }, []);

  useEffect(() => {
    if (isAdmin) {
      refreshAdminData();
    }
  }, [isAdmin, refreshAdminData]);

  const handleSaved = async () => {
    await refreshAdminData();
    await onProductsChanged();
  };

  const handleTogglePublish = async (product: Product) => {
    setActionError('');
    try {
      const nextStatus =
        product.status === 'published' ? 'draft' : 'published';
      await toggleProductStatus(product.id, nextStatus);
      await handleSaved();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleStockChange = async (product: Product, delta: number) => {
    setActionError('');
    try {
      await updateProductStock(product.id, product.stock + delta);
      await handleSaved();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Stock update failed.');
    }
  };

  const handleDelete = async (productId: string) => {
    setActionError('');
    try {
      await deleteProductInDb(productId);
      setConfirmDeleteId(null);
      if (editingProduct?.id === productId) {
        setEditingProduct(null);
      }
      await handleSaved();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleOrderStatusChange = async (
    orderId: string,
    nextStatus: string
  ) => {
    setActionError('');
    try {
      await updateOrderStatusAdmin(orderId, nextStatus);
      await refreshAdminData();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Order status update failed.'
      );
    }
  };

  const handleStartEdit = (product: Product) => {
    setActiveTab('products');
    setEditingProduct(product);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-stone-500">
        Checking permissions...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <section className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-stone-100 mx-auto flex items-center justify-center text-stone-600">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-2xl font-semibold text-stone-900">
            Admin Access Required
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            {!user
              ? 'Please sign in with an administrator account to manage MANSHALA products.'
              : 'Your account has customer permissions only. Only authorized administrators can open this dashboard.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate(user ? 'home' : 'login')}
            className="px-5 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 cursor-pointer"
          >
            {user ? 'Return to Store' : 'Go to Sign In'}
          </button>
        </div>
      </section>
    );
  }

  const publishedCount = adminProducts.filter(
    (p) => p.status === 'published'
  ).length;
  const lowStockCount = adminProducts.filter((p) => p.stock <= 5).length;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            <ShieldCheck className="w-4 h-4" />
            <span>Authorized Admin Session</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-stone-900">
            MANSHALA Store Manager
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {activeTab === 'products' && (
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setShowForm((prev) => !prev);
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-stone-900 rounded-lg hover:bg-stone-800 cursor-pointer"
            >
              {showForm && !editingProduct ? 'Hide Uploader' : '+ New Product'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="px-4 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-100 cursor-pointer"
          >
            View Storefront
          </button>
        </div>
      </div>

      {/* Admin Section Switcher */}
      <div className="flex gap-2 border-b border-stone-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className={`px-4 py-2 text-sm font-medium rounded-lg cursor-pointer ${
            activeTab === 'products'
              ? 'bg-stone-900 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          Products ({adminProducts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2 text-sm font-medium rounded-lg cursor-pointer ${
            activeTab === 'orders'
              ? 'bg-stone-900 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          Orders ({adminOrders.length})
        </button>
        <button
       type="button"
       onClick={() => setActiveTab('import')}
       className={`px-4 py-2 text-sm font-medium rounded-lg cursor-pointer ${
         activeTab === 'import'
           ? 'bg-stone-900 text-white'
           : 'text-stone-600 hover:bg-stone-100'
       }`}
     >
       Import & Seed
     </button>
      </div>

      {actionError && (
        <div className="p-3.5 text-xs sm:text-sm bg-rose-50 border border-rose-200 text-rose-800 rounded-lg">
          {actionError}
        </div>
      )}

      {activeTab === 'products' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-stone-200/80 rounded-xl p-5">
              <p className="text-xs uppercase tracking-wider text-stone-500">
                Total Products
              </p>
              <p className="text-2xl font-semibold text-stone-900 mt-1 tabular-nums">
                {adminProducts.length}
              </p>
            </div>
            <div className="bg-white border border-stone-200/80 rounded-xl p-5">
              <p className="text-xs uppercase tracking-wider text-stone-500">
                Published Live
              </p>
              <p className="text-2xl font-semibold text-stone-900 mt-1 tabular-nums">
                {publishedCount}
              </p>
            </div>
            <div className="bg-white border border-stone-200/80 rounded-xl p-5">
              <p className="text-xs uppercase tracking-wider text-stone-500">
                Low Stock (≤ 5)
              </p>
              <p className="text-2xl font-semibold text-stone-900 mt-1 tabular-nums">
                {lowStockCount}
              </p>
            </div>
          </div>

          {showForm && (
            <ProductUploader
              categories={categories}
              editingProduct={editingProduct}
              onCancelEdit={() => setEditingProduct(null)}
              onProductSaved={handleSaved}
            />
          )}

          <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-stone-200">
              <h2 className="font-serif text-xl font-semibold text-stone-900">
                Product Catalog ({adminProducts.length})
              </h2>
            </div>

            {adminProducts.length === 0 ? (
              <div className="p-10 text-center text-sm text-stone-500">
                No products in your database yet. Use the form above to publish
                your first item!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      <th className="py-3.5 px-6">Product</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Price</th>
                      <th className="py-3.5 px-4">Stock</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-sm">
                    {adminProducts.map((product) => (
                      <tr key={product.id} className="hover:bg-stone-50/70">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3.5 min-w-[200px]">
                            <div className="w-12 h-12 rounded-lg overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                              <ProductImage
                                src={product.image}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div>
                              <p className="font-medium text-stone-900">
                                {product.name}
                              </p>
                              <p className="text-xs text-stone-500">
                                {product.brand}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 text-stone-600 whitespace-nowrap">
                          {product.category}
                        </td>

                        <td className="py-4 px-4 tabular-nums whitespace-nowrap">
                          <span className="font-medium text-stone-900">
                            ₹
                            {(
                              product.discountPrice ?? product.price
                            ).toLocaleString('en-IN')}
                          </span>
                          {product.discountPrice && (
                            <span className="ml-2 text-xs text-stone-400 line-through">
                              ₹{product.price.toLocaleString('en-IN')}
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="inline-flex items-center border border-stone-200 rounded-lg bg-white">
                            <button
                              type="button"
                              onClick={() => handleStockChange(product, -1)}
                              aria-label="Decrease stock"
                              className="p-1.5 text-stone-600 hover:bg-stone-100 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 text-xs font-semibold tabular-nums">
                              {product.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleStockChange(product, 1)}
                              aria-label="Increase stock"
                              className="p-1.5 text-stone-600 hover:bg-stone-100 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(product)}
                            className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                              product.status === 'published'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200'
                            }`}
                          >
                            {product.status === 'published'
                              ? 'Published'
                              : 'Draft'}
                          </button>
                        </td>

                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          {confirmDeleteId === product.id ? (
                            <div className="inline-flex items-center gap-2">
                              <span className="text-xs text-stone-600">
                                Delete?
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDelete(product.id)}
                                className="px-2.5 py-1 text-xs font-medium bg-rose-600 text-white rounded hover:bg-rose-700 cursor-pointer"
                              >
                                Yes
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1 text-xs font-medium bg-stone-100 text-stone-700 rounded hover:bg-stone-200 cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleStartEdit(product)}
                                aria-label={`Edit ${product.name}`}
                                className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(product.id)}
                                aria-label={`Delete ${product.name}`}
                                className="p-2 text-stone-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-4">
          {adminOrders.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center text-sm text-stone-500">
              No customer orders yet.
            </div>
          ) : (
            adminOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                  <div>
                    <p className="text-base font-semibold text-stone-900">
                      {order.order_number} ·{' '}
                      <span className="tabular-nums">
                        ₹{Number(order.total).toLocaleString('en-IN')}
                      </span>
                    </p>
                    <p className="text-xs text-stone-500">
                      {order.shipping_address.fullName} (
                      {order.shipping_address.phone}) ·{' '}
                      {order.shipping_address.city},{' '}
                      {order.shipping_address.state}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs text-stone-500">
                      {order.payment_method === 'cod'
                        ? 'Cash on Delivery'
                        : 'Razorpay Test'}
                    </span>
                    <select
                      value={order.order_status}
                      onChange={(e) =>
                        handleOrderStatusChange(order.id, e.target.value)
                      }
                      aria-label={`Order status for ${order.order_number}`}
                      className="px-3 py-1.5 text-xs font-medium bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900 cursor-pointer"
                    >
                      <option value="placed">Placed</option>
                      <option value="packed">Packed</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5 text-sm text-stone-700">
                  {order.order_items.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span>
                        {item.product_name} × {item.quantity}
                      </span>
                      <span className="tabular-nums">
                        ₹
                        {(Number(item.unit_price) * item.quantity).toLocaleString(
                          'en-IN'
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
      {activeTab === 'import' && (
     <ProductImporter
       categories={categories}
       existingProducts={adminProducts}
       onImportComplete={handleSaved}
     />
   )}
    </section>
  );
}