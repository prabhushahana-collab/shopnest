import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import {
  extractApiError,
  formatCurrency,
  formatDate,
  ordersApi,
} from '../services/api';
import type { Order } from '../types';
import { useToast } from '../context/ToastContext';
import { getOrderStatusColor } from '../components/OrderStatusTimeline';
import { ProductImage } from '../components/ProductImage';

export function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const { showToast } = useToast();

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await ordersApi.myOrders();
      setOrders(res.orders);
    } catch (err) {
      showToast(extractApiError(err, 'Unable to load your orders'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const handleCancelOrder = async (orderId: string) => {
    setCancellingId(orderId);
    try {
      const { order } = await ordersApi.cancel(orderId);
      setOrders((prev) => prev.map((o) => (o._id === order._id ? order : o)));
      setConfirmCancelId(null);
      showToast(`Order ${order.orderNumber} cancelled`, 'neutral');
    } catch (err) {
      showToast(extractApiError(err, 'Could not cancel order'), 'error');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-10">
      <div className="pb-6 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111318]">
            My Orders
          </h1>
          <p className="text-sm text-slate-600">
            Track live order status, view receipts, or cancel eligible purchases.
          </p>
        </div>
        <p className="text-sm text-slate-500 tabular-nums">
          {loading ? 'Loading...' : `${orders.length} total orders`}
        </p>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">
          Loading your order history...
        </div>
      ) : orders.length === 0 ? (
        <div className="my-12 py-16 px-6 text-center border border-slate-200 rounded-2xl bg-[#F8FAFC] space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500">
            <Package className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-semibold text-[#111318]">
            No orders placed yet
          </h2>
          <p className="text-sm text-slate-600 max-w-sm mx-auto">
            Once you complete checkout, your order receipt and real-time
            fulfillment timeline will appear here.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#111318] hover:bg-indigo-600 rounded-lg transition-colors"
          >
            <span>Start Shopping</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => {
            const canCancel =
              order.orderStatus === 'Pending' ||
              order.orderStatus === 'Confirmed';

            return (
              <article
                key={order._id}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-mono font-semibold text-[#111318]">
                      {order.orderNumber}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-600">
                      {formatDate(order.createdAt)}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={`font-semibold ${getOrderStatusColor(
                        order.orderStatus
                      )}`}
                    >
                      {order.orderStatus}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500">{order.paymentStatus}</span>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-mono text-base font-bold text-[#111318] tabular-nums">
                      {formatCurrency(order.totalAmount)}
                    </span>
                    <Link
                      to={`/orders/${order._id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#111318] hover:bg-indigo-600 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <span>Track Order</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4">
                    {order.products.slice(0, 3).map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-center gap-3"
                      >
                        <div className="w-12 aspect-[4/3] rounded-md overflow-hidden border border-slate-200 bg-[#F4F5F7] shrink-0">
                          <ProductImage
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="text-xs">
                          <p className="font-medium text-[#111318] max-w-[180px] truncate">
                            {item.name}
                          </p>
                          <p className="text-slate-500 tabular-nums">
                            Qty {item.quantity} · {formatCurrency(item.price)}
                          </p>
                        </div>
                      </div>
                    ))}
                    {order.products.length > 3 && (
                      <span className="text-xs text-slate-500">
                        +{order.products.length - 3} more items
                      </span>
                    )}
                  </div>

                  {canCancel && (
                    <div className="flex items-center gap-2 shrink-0">
                      {confirmCancelId === order._id ? (
                        <>
                          <span className="text-xs text-slate-600">
                            Cancel this order?
                          </span>
                          <button
                            type="button"
                            disabled={cancellingId === order._id}
                            onClick={() => void handleCancelOrder(order._id)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md"
                          >
                            {cancellingId === order._id
                              ? 'Cancelling...'
                              : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#111318]"
                          >
                            Keep
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(order._id)}
                          className="text-xs font-semibold text-red-700 hover:text-red-800 whitespace-nowrap"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
