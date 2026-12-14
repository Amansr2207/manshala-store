import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, Package, Heart, User, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import { fetchMyOrders } from '../lib/orderService';
import ProductImage from '../components/common/ProductImage';
import type { OrderRecord, PageView, Product } from '../types/product';

interface AccountPageProps {
  wishlistProducts: Product[];
  onNavigate: (page: PageView) => void;
  onSelectProduct: (product: Product) => void;
  onRemoveWishlist: (productId: string) => void;
}

type AccountTab = 'orders' | 'wishlist' | 'profile';

export default function AccountPage({
  wishlistProducts,
  onNavigate,
  onSelectProduct,
  onRemoveWishlist,
}: AccountPageProps) {
  const { user, profile, isAdmin, signOut, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<AccountTab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone);
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    setLoadingOrders(true);
    fetchMyOrders(user.id).then((data) => {
      setOrders(data);
      setLoadingOrders(false);
    });
  }, [user]);

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setSaving(true);
    setMessage('');

    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim(), phone: phone.trim() })
      .eq('id', user.id);

    await refreshProfile();
    setSaving(false);
    setMessage(error ? error.message : 'Profile saved to database.');
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
            My Account
          </p>
          <h1 className="font-serif text-3xl font-semibold text-stone-900">
            {profile?.full_name || 'Welcome'}
          </h1>
          <p className="text-sm text-stone-500">{profile?.email || user?.email}</p>
        </div>

        <button
          type="button"
          onClick={async () => {
            await signOut();
            onNavigate('home');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-100 cursor-pointer w-fit"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {isAdmin && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-amber-900">
            <ShieldCheck className="w-5 h-5 shrink-0" />
            <span>You have Administrator access for MANSHALA.</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="px-3.5 py-2 text-xs font-medium bg-stone-900 text-white rounded-lg hover:bg-stone-800 whitespace-nowrap cursor-pointer"
          >
            Open Admin
          </button>
        </div>
      )}

      {/* Account Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg cursor-pointer ${
            activeTab === 'orders'
              ? 'bg-stone-900 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>My Orders ({orders.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('wishlist')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg cursor-pointer ${
            activeTab === 'wishlist'
              ? 'bg-stone-900 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Heart className="w-4 h-4" />
          <span>Wishlist ({wishlistProducts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-stone-900 text-white'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Profile Details</span>
        </button>
      </div>

      {/* Tab 1: My Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {loadingOrders ? (
            <p className="text-sm text-stone-500 py-8">Loading orders...</p>
          ) : orders.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-3">
              <p className="text-base font-medium text-stone-900">
                No orders placed yet
              </p>
              <p className="text-sm text-stone-500">
                When you place an order, it will appear here with tracking
                updates.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="px-5 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 cursor-pointer"
              >
                Explore Store
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      Order {order.order_number}
                    </p>
                    <p className="text-xs text-stone-500">
                      {new Date(order.created_at).toLocaleDateString('en-IN', {
                        dateStyle: 'medium',
                      })}{' '}
                      ·{' '}
                      {order.payment_method === 'cod'
                        ? 'Cash on Delivery'
                        : 'Razorpay Test Mode'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 text-xs font-medium uppercase tracking-wider bg-stone-100 text-stone-800 rounded-md">
                      {order.order_status}
                    </span>
                    <span className="text-base font-semibold text-stone-900 tabular-nums">
                      ₹{Number(order.total).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  {order.order_items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between text-stone-700"
                    >
                      <span>
                        {item.product_name} × {item.quantity}
                        {item.selected_size ? ` (${item.selected_size})` : ''}
                        {item.selected_color ? ` · ${item.selected_color}` : ''}
                      </span>
                      <span className="tabular-nums font-medium">
                        ₹
                        {(Number(item.unit_price) * item.quantity).toLocaleString(
                          'en-IN'
                        )}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-stone-500 pt-2 border-t border-stone-100">
                  Deliver to: {order.shipping_address.fullName},{' '}
                  {order.shipping_address.line1}, {order.shipping_address.city}{' '}
                  - {order.shipping_address.postalCode}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Saved Wishlist */}
      {activeTab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-3">
              <p className="text-base font-medium text-stone-900">
                Your wishlist is empty
              </p>
              <p className="text-sm text-stone-500">
                Tap "Save to Wishlist" on any product page to keep track of
                favorites.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {wishlistProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white border border-stone-200 rounded-xl p-4 flex items-center gap-4"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="w-20 h-20 rounded-lg overflow-hidden bg-stone-100 shrink-0 cursor-pointer"
                  >
                    <ProductImage
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="text-sm font-semibold text-stone-900 hover:underline text-left truncate block w-full cursor-pointer"
                    >
                      {product.name}
                    </button>
                    <p className="text-sm text-stone-600 tabular-nums mt-0.5">
                      ₹
                      {(product.discountPrice ?? product.price).toLocaleString(
                        'en-IN'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveWishlist(product.id)}
                    aria-label={`Remove ${product.name} from wishlist`}
                    className="p-2 text-stone-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Profile Details */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-stone-200/80 rounded-2xl p-6 sm:p-8 space-y-5 max-w-xl"
        >
          <h2 className="text-base font-semibold text-stone-900">
            Personal Details
          </h2>

          {message && (
            <p className="text-xs sm:text-sm p-3 rounded-lg bg-stone-100 text-stone-800">
              {message}
            </p>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-stone-700">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-stone-700">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      )}
    </section>
  );
}