import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  adminApi,
  extractApiError,
  formatCurrency,
  formatDate,
} from '../../services/api';
import type { AdminStats, OrderStatus } from '../../types';
import { getOrderStatusColor } from '../../components/OrderStatusTimeline';

const STATUS_KEYS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .stats()
      .then((data) => setStats(data))
      .catch((err) => setError(extractApiError(err, 'Failed to load analytics.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-52 bg-slate-200 rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-white border border-slate-200"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-6 rounded-xl border border-red-200 bg-red-50 text-sm text-red-700">
        {error || 'Unable to load dashboard analytics.'}
      </div>
    );
  }

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatCurrency(stats.totalRevenue),
      note: 'Excluding cancelled orders',
    },
    {
      label: 'Total Orders',
      value: String(stats.totalOrders),
      note: 'All recorded purchases',
    },
    {
      label: 'Total Products',
      value: String(stats.totalProducts),
      note: 'Active catalog SKUs',
    },
    {
      label: 'Total Users',
      value: String(stats.totalUsers),
      note: 'Registered accounts',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111318]">
            Store Overview
          </h1>
          <p className="text-sm text-slate-600">
            Live operational analytics computed directly from ShopNest database records.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
          >
            <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            <p className="font-mono text-2xl font-bold text-[#111318] tabular-nums">
              {kpi.value}
            </p>
            <p className="text-xs text-slate-500">{kpi.note}</p>
          </div>
        ))}
      </div>

      {/* Order Status Breakdown */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#111318]">
          Order Pipeline Breakdown
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {STATUS_KEYS.map((status) => (
            <div
              key={status}
              className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200/80 space-y-1"
            >
              <p className={`text-xs font-semibold ${getOrderStatusColor(status)}`}>
                {status}
              </p>
              <p className="font-mono text-xl font-bold text-[#111318] tabular-nums">
                {stats.statusBreakdown[status] ?? 0}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Two-Column Tables: Recent Orders & Low Stock Watch */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-bold text-[#111318]">
              Recent Orders
            </h2>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              <span>Manage all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {stats.recentOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No orders recorded yet. Orders placed by customers will appear here immediately.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-500">
                    <th className="py-3 px-5">Order</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.recentOrders.map((order) => (
                    <tr key={order._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5">
                        <p className="font-mono text-xs font-semibold text-[#111318]">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDate(order.createdAt)}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#111318] truncate max-w-[160px]">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-slate-500 truncate max-w-[160px]">
                          {order.customerEmail}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-semibold ${getOrderStatusColor(
                            order.orderStatus
                          )}`}
                        >
                          {order.orderStatus}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right font-mono font-semibold text-[#111318] tabular-nums">
                        {formatCurrency(order.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-bold text-[#111318]">
              Low Stock Watchlist
            </h2>
            <Link
              to="/admin/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              <span>Update stock</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {stats.lowStockProducts.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              All catalog products currently have more than 10 units in stock.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.lowStockProducts.map((product) => (
                <div
                  key={product._id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#111318] truncate">
                      {product.name}
                    </p>
                    <p className="text-xs text-slate-500">{product.category}</p>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                      product.stock === 0 ? 'text-red-700' : 'text-amber-700'
                    }`}
                  >
                    {product.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
