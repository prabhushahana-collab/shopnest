import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Package } from 'lucide-react';
import { formatCurrency, formatDate, ordersApi } from '../services/api';
import type { Order } from '../types';
import { ProductImage } from '../components/ProductImage';

export function OrderSuccessPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const initialOrder = (location.state as { order?: Order } | null)?.order ?? null;

  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [loading, setLoading] = useState(!initialOrder);

  useEffect(() => {
    if (order || !id) return;
    ordersApi
      .getById(id)
      .then((res) => setOrder(res.order))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id, order]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-16 text-center text-sm text-slate-500">
        Loading your order confirmation...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-lg mx-auto my-20 px-6 py-12 text-center border border-slate-200 rounded-2xl space-y-4">
        <h1 className="text-xl font-bold text-[#111318]">Order receipt unavailable</h1>
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#111318] rounded-lg"
        >
          View My Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-5 py-14">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-7">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="font-mono text-xs font-semibold text-indigo-600">
              {order.orderNumber}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#111318]">
              Order {order.orderStatus} — Thank you, {order.shippingAddress.fullName.split(' ')[0]}
            </h1>
            <p className="text-sm text-slate-600">
              Placed on {formatDate(order.createdAt)} · {order.paymentMethod} ({order.paymentStatus})
            </p>
          </div>
        </div>

        <div className="border-t border-b border-slate-200/80 py-5 divide-y divide-slate-100">
          {order.products.map((item) => (
            <div
              key={item.productId}
              className="py-3 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-14 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-[#F4F5F7] shrink-0">
                  <ProductImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#111318] truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Qty {item.quantity} × {formatCurrency(item.price)}
                  </p>
                </div>
              </div>
              <p className="font-mono text-sm font-semibold text-[#111318] tabular-nums shrink-0">
                {formatCurrency(item.price * item.quantity)}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div className="space-y-1">
            <h2 className="text-xs font-semibold text-slate-500">
              Shipping Destination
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
          </div>

          <dl className="space-y-2">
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
            <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-[#111318]">
              <dt>Total Paid</dt>
              <dd className="font-mono tabular-nums">
                {formatCurrency(order.totalAmount)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="pt-4 flex flex-wrap items-center gap-3">
          <Link
            to={`/orders/${order._id}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
          >
            <Package className="w-4 h-4" />
            <span>Track Order Status</span>
          </Link>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#111318] bg-[#F4F5F7] hover:bg-slate-200 rounded-lg transition-colors"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
