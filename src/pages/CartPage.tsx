import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../services/api';
import { ProductImage } from '../components/ProductImage';

export function CartPage() {
  const {
    items,
    subtotal,
    shippingCost,
    totalAmount,
    itemCount,
    loading,
    updateQuantity,
    removeItem,
  } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const freeShippingRemaining = Math.max(0, 150 - subtotal);

  const handleProceed = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-10">
      <div className="pb-6 border-b border-slate-200/80 flex items-baseline justify-between gap-4">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111318]">
          Shopping Cart
        </h1>
        <p className="text-sm text-slate-500 tabular-nums">
          {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </p>
      </div>

      {loading && items.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-500">
          Loading your cart...
        </div>
      ) : items.length === 0 ? (
        <div className="my-12 py-16 px-6 text-center border border-slate-200 rounded-2xl bg-[#F8FAFC] space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-semibold text-[#111318]">
            Your cart is empty
          </h2>
          <p className="text-sm text-slate-600 max-w-sm mx-auto">
            Explore our catalog and add items to your cart to see live shipping
            estimates and proceed to checkout.
          </p>
          <div className="pt-2">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#111318] hover:bg-indigo-600 rounded-lg transition-colors"
            >
              <span>Browse Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Cart Items List */}
          <div className="lg:col-span-8 divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
            {items.map((item) => {
              const lineTotal = item.product.price * item.quantity;
              return (
                <div
                  key={item._id}
                  className="py-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center"
                >
                  <Link
                    to={`/products/${item.product._id}`}
                    className="w-28 aspect-[4/3] rounded-xl overflow-hidden border border-slate-200/80 bg-[#F4F5F7] shrink-0"
                  >
                    <ProductImage
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-full h-full"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{item.product.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {item.product.stock} in stock
                      </span>
                    </div>
                    <Link
                      to={`/products/${item.product._id}`}
                      className="block text-base font-semibold text-[#111318] hover:text-indigo-600 transition-colors truncate"
                    >
                      {item.product.name}
                    </Link>
                    <p className="font-mono text-sm text-slate-600 tabular-nums">
                      {formatCurrency(item.product.price)} each
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5 w-full sm:w-auto">
                    <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          void updateQuantity(item._id, item.quantity - 1)
                        }
                        aria-label={`Decrease quantity for ${item.product.name}`}
                        className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-[#111318] disabled:opacity-40"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.product.stock}
                        onClick={() =>
                          void updateQuantity(item._id, item.quantity + 1)
                        }
                        aria-label={`Increase quantity for ${item.product.name}`}
                        className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-[#111318] disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[84px]">
                      <p className="font-mono text-sm font-semibold text-[#111318] tabular-nums">
                        {formatCurrency(lineTotal)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void removeItem(item._id)}
                      aria-label={`Remove ${item.product.name}`}
                      className="p-2 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Summary Sidebar */}
          <aside className="lg:col-span-4 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-bold text-[#111318]">
              Order Summary
            </h2>

            {freeShippingRemaining > 0 ? (
              <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                Add{' '}
                <span className="font-mono font-semibold text-[#111318] tabular-nums">
                  {formatCurrency(freeShippingRemaining)}
                </span>{' '}
                more to unlock complimentary express shipping.
              </p>
            ) : (
              <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
                Your order qualifies for complimentary express shipping.
              </p>
            )}

            <dl className="space-y-3 text-sm pt-2">
              <div className="flex items-center justify-between text-slate-600">
                <dt>Subtotal</dt>
                <dd className="font-mono font-medium text-[#111318] tabular-nums">
                  {formatCurrency(subtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <dt>Estimated Shipping</dt>
                <dd className="font-mono font-medium text-[#111318] tabular-nums">
                  {shippingCost === 0 ? 'Free' : formatCurrency(shippingCost)}
                </dd>
              </div>
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-base font-bold text-[#111318]">
                <dt>Total</dt>
                <dd className="font-mono tabular-nums">
                  {formatCurrency(totalAmount)}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={handleProceed}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              <span>
                {isAuthenticated ? 'Proceed to Checkout' : 'Sign In to Checkout'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {!isAuthenticated && (
              <p className="text-xs text-slate-500 text-center">
                Your cart items are automatically synced to your account once you sign in.
              </p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
