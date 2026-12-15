import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  adminApi,
  extractApiError,
  formatCurrency,
  formatDate,
} from '../../services/api';
import type { Order, OrderStatus, User } from '../../types';
import { useToast } from '../../context/ToastContext';
import { getOrderStatusColor } from '../../components/OrderStatusTimeline';

const ALL_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'orders' | 'customers'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [orderRes, userRes] = await Promise.all([
          adminApi.orders(),
          adminApi.users(),
        ]);
        setOrders(orderRes.orders);
        setUsers(userRes.users);
      } catch (err) {
        showToast(extractApiError(err, 'Failed to load admin records'), 'error');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [showToast]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      const { order } = await adminApi.updateOrderStatus(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o._id === order._id ? order : o)));
      showToast(
        `Order ${order.orderNumber} updated to ${order.orderStatus}`,
        'success'
      );
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update order status'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders =
    statusFilter === 'All'
      ? orders
      : orders.filter((o) => o.orderStatus === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111318]">
            Orders & Customers
          </h1>
          <p className="text-sm text-slate-600">
            Update fulfillment statuses, inspect shipping details, and view registered accounts.
          </p>
        </div>

        {/* Segmented Control */}
        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'orders'
                ? 'bg-white text-[#111318] shadow-sm'
                : 'text-slate-600 hover:text-[#111318]'
            }`}
          >
            Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('customers')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'customers'
                ? 'bg-white text-[#111318] shadow-sm'
                : 'text-slate-600 hover:text-[#111318]'
            }`}
          >
            Customers ({users.length})
          </button>
        </div>
      </div>

      {activeTab === 'orders' ? (
        <>
          {/* Order Status Filter Row */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {['All', ...ALL_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  statusFilter === st
                    ? 'bg-[#111318] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-[#111318]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {loading ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Loading orders...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                {orders.length === 0
                  ? 'No customer orders have been placed yet.'
                  : `No orders in "${statusFilter}" status.`}
              </div>
            ) : (
              <div className="divide-y divide-slate-200/80">
                {filteredOrders.map((order) => {
                  const isOpen = expandedId === order._id;
                  return (
                    <div key={order._id} className="p-5 space-y-4">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-[#111318]">
                              {order.orderNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDate(order.createdAt)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{order.paymentMethod}</span>
                            <span aria-hidden="true">·</span>
                            <span>{order.paymentStatus}</span>
                          </div>
                          <p className="text-sm font-semibold text-[#111318]">
                            {order.customerName}{' '}
                            <span className="font-normal text-slate-500">
                              ({order.customerEmail})
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                          <span className="font-mono text-sm font-bold text-[#111318] tabular-nums">
                            {formatCurrency(order.totalAmount)}
                          </span>

                          <select
                            aria-label={`Update status for order ${order.orderNumber}`}
                            disabled={updatingId === order._id}
                            value={order.orderStatus}
                            onChange={(e) =>
                              void handleStatusChange(
                                order._id,
                                e.target.value as OrderStatus
                              )
                            }
                            className={`px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-indigo-600 ${getOrderStatusColor(
                              order.orderStatus
                            )}`}
                          >
                            {ALL_STATUSES.map((st) => (
                              <option
                                key={st}
                                value={st}
                                className="text-[#111318]"
                              >
                                {st}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isOpen ? null : order._id)
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
                          >
                            <span>{isOpen ? 'Hide Details' : 'Inspect'}</span>
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-6 text-sm">
                          <div className="md:col-span-7 space-y-2">
                            <p className="text-xs font-semibold text-slate-500">
                              Line Items ({order.products.length})
                            </p>
                            <ul className="space-y-2">
                              {order.products.map((item) => (
                                <li
                                  key={item.productId}
                                  className="flex items-center justify-between gap-4 text-xs"
                                >
                                  <span className="text-[#111318] font-medium">
                                    {item.name} × {item.quantity}
                                  </span>
                                  <span className="font-mono text-slate-700 tabular-nums">
                                    {formatCurrency(item.price * item.quantity)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="md:col-span-5 space-y-1 text-xs text-slate-600">
                            <p className="font-semibold text-slate-500 mb-1">
                              Shipping Address
                            </p>
                            <p className="font-medium text-[#111318]">
                              {order.shippingAddress.fullName}
                            </p>
                            <p>{order.shippingAddress.street}</p>
                            <p>
                              {order.shippingAddress.city},{' '}
                              {order.shippingAddress.state}{' '}
                              {order.shippingAddress.postalCode}
                            </p>
                            <p>{order.shippingAddress.country}</p>
                            <p className="pt-1 text-slate-500">
                              Phone: {order.shippingAddress.phone}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading registered accounts...
            </div>
          ) : users.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No registered users found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-500">
                    <th className="py-3 px-5">Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-5 text-right">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-semibold text-[#111318]">
                        {u.name}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{u.email}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            u.role === 'admin'
                              ? 'text-indigo-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {u.role === 'admin' ? 'Admin' : 'Customer'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {u.address?.city
                          ? `${u.address.city}, ${u.address.state || u.address.country}`
                          : '—'}
                      </td>
                      <td className="py-3.5 px-5 text-right text-xs text-slate-500 tabular-nums">
                        {formatDate(u.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
