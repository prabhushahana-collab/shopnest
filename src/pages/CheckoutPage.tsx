import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, CreditCard, Truck, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, formatCurrency, ordersApi } from '../services/api';
import { ProductImage } from '../components/ProductImage';

export function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, shippingCost, totalAmount, clearLocalCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.address?.phone || '');
  const [street, setStreet] = useState(user?.address?.street || '');
  const [city, setCity] = useState(user?.address?.city || '');
  const [stateRegion, setStateRegion] = useState(user?.address?.state || '');
  const [postalCode, setPostalCode] = useState(user?.address?.postalCode || '');
  const [country, setCountry] = useState(user?.address?.country || 'United States');
  const [paymentMethod, setPaymentMethod] = useState<
    'Demo Card Sandbox' | 'Cash on Delivery'
  >('Demo Card Sandbox');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="max-w-lg mx-auto my-20 px-6 py-12 text-center border border-slate-200 rounded-2xl space-y-4">
        <h1 className="text-xl font-bold text-[#111318]">
          Your cart is empty
        </h1>
        <p className="text-sm text-slate-600">
          Add products to your cart before proceeding to checkout.
        </p>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#111318] rounded-lg"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const { order } = await ordersApi.create({
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          street: street.trim(),
          city: city.trim(),
          state: stateRegion.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
        },
        paymentMethod,
      });

      clearLocalCart();
      showToast(`Order ${order.orderNumber} placed successfully`, 'success');
      navigate(`/order-success/${order._id}`, {
        replace: true,
        state: { order },
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to complete order.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-10">
      <div className="mb-8 space-y-2">
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#111318]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Cart</span>
        </Link>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111318]">
          Checkout
        </h1>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
      >
        {/* Left: Shipping & Sandbox Payment */}
        <div className="lg:col-span-7 space-y-8">
          <section className="p-6 sm:p-8 bg-white border border-slate-200 rounded-2xl space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#111318]">
                1. Shipping Details
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Signed in as {user?.email}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="ship-name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Recipient Full Name
                </label>
                <input
                  id="ship-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jordan Rivera"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ship-phone"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Phone Number
                </label>
                <input
                  id="ship-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ship-street"
                className="block text-xs font-semibold text-slate-700"
              >
                Street Address
              </label>
              <input
                id="ship-street"
                type="text"
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="742 Evergreen Terrace, Apt 4B"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="ship-city"
                  className="block text-xs font-semibold text-slate-700"
                >
                  City
                </label>
                <input
                  id="ship-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Seattle"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ship-state"
                  className="block text-xs font-semibold text-slate-700"
                >
                  State / Province
                </label>
                <input
                  id="ship-state"
                  type="text"
                  required
                  value={stateRegion}
                  onChange={(e) => setStateRegion(e.target.value)}
                  placeholder="WA"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ship-zip"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Postal Code
                </label>
                <input
                  id="ship-zip"
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="98101"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ship-country"
                className="block text-xs font-semibold text-slate-700"
              >
                Country
              </label>
              <input
                id="ship-country"
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>
          </section>

          <section className="p-6 sm:p-8 bg-white border border-slate-200 rounded-2xl space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#111318]">
                2. Payment Method (Demo Sandbox)
              </h2>
              <p className="text-xs text-slate-500">
                ShopNest runs in sandbox checkout mode—no real card numbers are
                requested, transmitted, or stored.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('Demo Card Sandbox')}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  paymentMethod === 'Demo Card Sandbox'
                    ? 'border-indigo-600 bg-indigo-50/40'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#111318]">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  <span>Demo Card Sandbox</span>
                </div>
                <p className="text-xs text-slate-500 mt-1.5">
                  Instant simulated authorization; marks order as Confirmed.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('Cash on Delivery')}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  paymentMethod === 'Cash on Delivery'
                    ? 'border-indigo-600 bg-indigo-50/40'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#111318]">
                  <Truck className="w-4 h-4 text-indigo-600" />
                  <span>Cash on Delivery</span>
                </div>
                <p className="text-xs text-slate-500 mt-1.5">
                  Pay upon delivery; creates order in Pending status.
                </p>
              </button>
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold text-[#111318]">
            Order Summary
          </h2>

          <ul className="divide-y divide-slate-200/80 max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={item._id} className="py-3 flex items-center gap-3.5">
                <div className="w-16 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0">
                  <ProductImage
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-full h-full"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#111318] truncate">
                    {item.product.name}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Qty {item.quantity} × {formatCurrency(item.product.price)}
                  </p>
                </div>
                <p className="font-mono text-sm font-semibold text-[#111318] tabular-nums shrink-0">
                  {formatCurrency(item.product.price * item.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="space-y-2.5 pt-4 border-t border-slate-200 text-sm">
            <div className="flex justify-between text-slate-600">
              <dt>Subtotal</dt>
              <dd className="font-mono font-medium text-[#111318] tabular-nums">
                {formatCurrency(subtotal)}
              </dd>
            </div>
            <div className="flex justify-between text-slate-600">
              <dt>Shipping</dt>
              <dd className="font-mono font-medium text-[#111318] tabular-nums">
                {shippingCost === 0 ? 'Free' : formatCurrency(shippingCost)}
              </dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-slate-200 text-base font-bold text-[#111318]">
              <dt>Total Due</dt>
              <dd className="font-mono tabular-nums">
                {formatCurrency(totalAmount)}
              </dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors"
          >
            <Lock className="w-4 h-4" />
            <span>
              {submitting
                ? 'Validating Stock & Placing Order...'
                : `Place Order · ${formatCurrency(totalAmount)}`}
            </span>
          </button>

          <p className="text-xs text-slate-500 text-center">
            Final prices and inventory are re-verified on the server before
            confirming your order.
          </p>
        </aside>
      </form>
    </div>
  );
}
