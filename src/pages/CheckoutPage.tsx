import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Lock, Truck, CreditCard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isDatabaseId, placeOrder } from '../lib/orderService';
import type {
  CartItem,
  PageView,
  PaymentMethod,
} from '../types/product';

interface CheckoutPageProps {
  items: CartItem[];
  onNavigate: (page: PageView) => void;
  onOrderComplete: () => Promise<void>;
}

export default function CheckoutPage({
  items,
  onNavigate,
  onOrderComplete,
}: CheckoutPageProps) {
  const { user, profile } = useAuth();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    total: number;
  } | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName((prev) => prev || profile.full_name);
      setPhone((prev) => prev || profile.phone);
    }
  }, [profile]);

  const subtotal = items.reduce((sum, item) => {
    const unit = item.product.discountPrice ?? item.product.price;
    return sum + unit * item.quantity;
  }, 0);
  const shippingFee = subtotal >= 999 || subtotal === 0 ? 0 : 99;
  const total = subtotal + shippingFee;

  if (confirmedOrder) {
    return (
      <section className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Order Confirmed
            </p>
            <h1 className="font-serif text-3xl font-semibold text-stone-900">
              Thank you for your order
            </h1>
            <p className="text-sm text-stone-600">
              Order Number:{' '}
              <span className="font-semibold text-stone-900">
                {confirmedOrder.orderNumber}
              </span>{' '}
              · Total ₹{confirmedOrder.total.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="px-5 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 cursor-pointer"
            >
              View My Orders
            </button>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="px-5 py-2.5 bg-white border border-stone-200 text-stone-700 text-sm font-medium rounded-lg hover:bg-stone-50 cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-4">
          <Lock className="w-8 h-8 text-stone-500 mx-auto" />
          <h1 className="font-serif text-2xl font-semibold text-stone-900">
            Sign in to Checkout
          </h1>
          <p className="text-sm text-stone-600">
            Please sign in or create a free customer account so we can save your
            order history and shipping updates.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-5 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 cursor-pointer"
          >
            Go to Sign In
          </button>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-serif text-2xl font-semibold text-stone-900">
          Your bag is empty
        </h1>
        <p className="text-sm text-stone-600">
          Add at least one product to your bag before checking out.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('shop')}
          className="px-5 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 cursor-pointer"
        >
          Browse Catalog
        </button>
      </section>
    );
  }

  const hasNonDbItems = items.some((i) => !isDatabaseId(i.product.id));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg('');

    if (hasNonDbItems) {
      setErrorMsg(
        'Your bag contains sample preview items. Please remove them and add a product published from your Admin Dashboard.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await placeOrder(
        {
          fullName: fullName.trim(),
          phone: phone.trim(),
          line1: line1.trim(),
          city: city.trim(),
          state: stateName.trim(),
          postalCode: postalCode.trim(),
        },
        paymentMethod,
        items
      );

      await onOrderComplete();
      setConfirmedOrder({
        orderNumber: result.order_number,
        total: result.total,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-stone-200 pb-5">
        <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
          MANSHALA Checkout
        </p>
        <h1 className="font-serif text-3xl font-semibold text-stone-900 mt-1">
          Shipping & Payment
        </h1>
      </div>

      {errorMsg && (
        <div className="p-4 text-sm bg-rose-50 border border-rose-200 text-rose-800 rounded-xl">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-7 space-y-4">
            <h2 className="text-base font-semibold text-stone-900">
              Delivery Address
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-stone-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-stone-700">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-medium text-stone-700">
                  Street Address / House No. *
                </label>
                <input
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="42 MG Road, Indiranagar"
                  className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-stone-700">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-stone-700">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-stone-700">
                  PIN Code *
                </label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="560038"
                  className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-7 space-y-4">
            <h2 className="text-base font-semibold text-stone-900">
              Payment Method
            </h2>

            <label
              className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer ${
                paymentMethod === 'cod'
                  ? 'border-stone-900 bg-stone-50'
                  : 'border-stone-200'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === 'cod'}
                onChange={() => setPaymentMethod('cod')}
                className="mt-1 accent-stone-900"
              />
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <Truck className="w-4 h-4" />
                  <span>Cash on Delivery (COD)</span>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  Pay in cash or UPI when your order reaches your doorstep.
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer ${
                paymentMethod === 'razorpay_test'
                  ? 'border-stone-900 bg-stone-50'
                  : 'border-stone-200'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === 'razorpay_test'}
                onChange={() => setPaymentMethod('razorpay_test')}
                className="mt-1 accent-stone-900"
              />
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <CreditCard className="w-4 h-4" />
                  <span>Razorpay Test Mode (Simulated)</span>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  Simulates an instant online payment for testing without real
                  cards or charges.
                </p>
              </div>
            </label>
          </div>
        </div>

        <aside className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6 sm:p-7 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold text-stone-900 border-b border-stone-100 pb-3">
            Order Summary ({items.length})
          </h2>

          <div className="space-y-3 text-sm">
            {items.map((item) => {
              const unit = item.product.discountPrice ?? item.product.price;
              return (
                <div
                  key={`${item.product.id}-${item.selectedSize ?? 'd'}-${item.selectedColor ?? 'd'}`}
                  className="flex justify-between gap-3 text-stone-700"
                >
                  <span>
                    {item.product.name} × {item.quantity}
                  </span>
                  <span className="font-medium tabular-nums shrink-0">
                    ₹{(unit * item.quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="border-t border-stone-100 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal</span>
              <span className="tabular-nums">
                ₹{subtotal.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Shipping</span>
              <span className="tabular-nums">
                {shippingFee === 0 ? 'Free' : `₹${shippingFee}`}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-stone-900 pt-2 border-t border-stone-100">
              <span>Total</span>
              <span className="tabular-nums">
                ₹{total.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Placing Order...' : 'Place Order'}
          </button>
        </aside>
      </form>
    </section>
  );
}