import { X, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react';
import ProductImage from '../common/ProductImage';
import { getDynamicPricing } from '../../utils/pricing';
type CartItem = {
  product: Parameters<typeof getDynamicPricing>[0];
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
};

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (
    productId: string,
    delta: number,
    selectedSize?: string,
    selectedColor?: string
  ) => void;
  onRemoveItem: (
    productId: string,
    selectedSize?: string,
    selectedColor?: string
  ) => void;
  onCheckout: () => void;
}

export default function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout
}: CartDrawerProps) {
  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => {
  const { totalPrice } = getDynamicPricing(
    item.product,
    item.quantity,
    item.selectedSize
  );
  return sum + totalPrice;
  }, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-stone-900/35 backdrop-blur-[1px]"
        aria-hidden="true"
      />

      <aside
        aria-label="Shopping Bag"
        className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-stone-200"
      >
        <div className="px-6 py-5 border-b border-stone-200 flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-stone-900">
            Your Bag
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
              <ShoppingBag className="w-10 h-10 text-stone-300 stroke-[1.5]" />
              <p className="text-base font-medium text-stone-800">
                Your bag is empty
              </p>
              <p className="text-sm text-stone-500 max-w-xs">
                Browse the collection and add pieces you love to preview your
                order here.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const { unitPrice, bulkApplied, bulkPercentOff } = getDynamicPricing(
              item.product,
              item.quantity,
              item.selectedSize
              );
              return (
                <div
                  key={`${item.product.id}-${item.selectedSize ?? 'default'}-${item.selectedColor ?? 'default'}`}
                  className="flex gap-4 pb-5 border-b border-stone-100"
                >
                  <div className="w-20 h-20 rounded-lg bg-stone-100 overflow-hidden shrink-0">
                    <ProductImage
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-stone-900 truncate">
                        {item.product.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          onRemoveItem(
                            item.product.id,
                            item.selectedSize,
                            item.selectedColor
                          )
                        }
                        aria-label={`Remove ${item.product.name}`}
                        className="text-stone-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-stone-500">
                      {item.selectedSize
                        ? `Size: ${item.selectedSize}`
                        : item.product.category}
                      {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                    </p>
                    {bulkApplied && <p className="text-[11px] font-medium text-emerald-700">{bulkPercentOff}% bulk discount applied</p>}
                    <div className="flex items-center justify-between pt-2">
                      <div className="inline-flex items-center border border-stone-200 rounded-lg">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(
                              item.product.id,
                              -1,
                              item.selectedSize,
                              item.selectedColor
                            )
                          }
                          aria-label="Decrease quantity"
                          className="p-1.5 text-stone-600 hover:bg-stone-100 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(
                              item.product.id,
                              1,
                              item.selectedSize,
                              item.selectedColor
                            )
                          }
                          aria-label="Increase quantity"
                          className="p-1.5 text-stone-600 hover:bg-stone-100 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-stone-900 tabular-nums">
                        ₹{(unitPrice * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-stone-200 bg-stone-50 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-600">Subtotal</span>
              <span className="text-lg font-semibold text-stone-900 tabular-nums">
                ₹{subtotal.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="text-xs text-stone-500">
           Free shipping across India on orders ₹999 and above.
         </p>
         <button
           type="button"
           onClick={() => {
             onClose();
             onCheckout();
           }}
           className="w-full py-3 px-4 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 transition-colors cursor-pointer"
         >
           Proceed to Checkout
         </button>
          </div>
        )}
      </aside>
    </div>
  );
}