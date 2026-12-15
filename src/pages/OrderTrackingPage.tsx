import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  extractApiError,
  formatCurrency,
  formatDate,
  ordersApi,
} from '../services/api';
import type { Order } from '../types';
import { useToast } from '../context/ToastContext';
import {
  getOrderStatusColor,
  OrderStatusTimeline,
} from '../components/OrderStatusTimeline';
import { ProductImage } from '../components/ProductImage';

export function OrderTrackingPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    ordersApi
      .getById(id)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(extractApiError(err, 'Order not found.')))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const res = await ordersApi.cancel(order._id);
      setOrder(res.order);
      setConfirmCancel(false);
      showToast('Order cancelled and stock returned to inventory', 'neutral');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to cancel order'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-16 text-center text-sm text-slate-500">
        Loading tracking details...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-lg mx-auto my-20 px-6 py-12 text-center border border-slate-200 rounded-2xl space-y-4">
        <h1 className="text-xl font-bold text-[#111318]">
          {error || 'Order not found'}
        </h1>
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#111318] rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My Orders</span>
        </Link>
      </div>
    );
  }

  const canCancel =
    order.orderStatus === 'Pending' || order.orderStatus === 'Confirmed';

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#111318]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to My Orders</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200/80">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-indigo-600">
                {order.orderNumber}
              </span>
              <span aria-hidden="true">·</span>
              <span>Placed {formatDate(order.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span>{order.paymentMethod}</span>
              <span aria-hidden="true">·</span>
              <span>{order.paymentStatus}</span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#111318]">
              Order Tracking
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <span
              className={`text-sm font-semibold ${getOrderStatusColor(
                order.orderStatus
              )}`}
            >
              Status: {order.orderStatus}
            </span>

            {canCancel && !confirmCancel && (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="px-3.5 py-2 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Cancel Order
              </button>
            )}
          </div>
        </div>
      </div>

      {confirmCancel && (
        <div className="p-4 rounded-xl border border-red-200 bg-red-50/70 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-red-800 font-medium">
            Confirm cancellation of order {order.orderNumber}? Reserved stock will
            be released immediately.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={cancelling}
              onClick={() => void handleCancel()}
              className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
            >
              {cancelling ? 'Cancelling...' : 'Yes, Cancel Order'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmCancel(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg"
            >
              Keep Order
            </button>
          </div>
        </div>
      )}

      {/* Visual Order Progress Timeline */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#111318]">
          Fulfillment Timeline
        </h2>
        <OrderStatusTimeline status={order.orderStatus} />
      </section>

      {/* Details Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#111318]">
            Items in This Order
          </h2>
          <div className="divide-y divide-slate-100">
            {order.products.map((item) => (
              <div
                key={item.productId}
                className="py-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <Link
                    to={`/products/${item.productId}`}
                    className="w-20 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-[#F4F5F7] shrink-0"
                  >
                    <ProductImage
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full"
                    />
                  </Link>
                  <div className="min-w-0">
                    <Link
                      to={`/products/${item.productId}`}
                      className="text-sm font-semibold text-[#111318] hover:text-indigo-600 truncate block"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Quantity: {item.quantity} × {formatCurrency(item.price)}
                    </p>
                  </div>
                </div>
                <p className="font-mono text-sm font-semibold text-[#111318] tabular-nums shrink-0">
                  {formatCurrency(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>
        </section>

        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#111318]">
              Order Summary
            </h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Subtotal</dt>
                <dd className="font-mono tabular-nums">
                  {formatCurrency(order.subtotal)}
                </dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>Shipping</dt>
                <dd className="font-mono tabular-nums">
                  {order.shippingCost === 0
                    ? 'Free'
                    : formatCurrency(order.shippingCost)}
                </dd>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-slate-200 font-bold text-[#111318]">
                <dt>Total</dt>
                <dd className="font-mono tabular-nums">
                  {formatCurrency(order.totalAmount)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-1.5 text-sm">
            <h2 className="font-display text-base font-bold text-[#111318] mb-2">
              Shipping Address
            </h2>
            <p className="font-medium text-[#111318]">
              {order.shippingAddress.fullName}
            </p>
            <p className="text-slate-600">{order.shippingAddress.street}</p>
            <p className="text-slate-600">
              {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
              {order.shippingAddress.postalCode}
            </p>
            <p className="text-slate-600">{order.shippingAddress.country}</p>
            <p className="text-slate-500 pt-1">{order.shippingAddress.phone}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
