import { Check, XCircle } from 'lucide-react';
import type { OrderStatus } from '../types';

const PIPELINE_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
];

const STEP_DESCRIPTIONS: Record<OrderStatus, string> = {
  Pending: 'Order received and awaiting confirmation.',
  Confirmed: 'Payment verified and order scheduled for fulfillment.',
  Processing: 'Items are being picked, inspected, and packed.',
  Shipped: 'Package handed to carrier and in transit.',
  Delivered: 'Delivered to your shipping address.',
  Cancelled: 'Order cancelled and inventory released.',
};

export function getOrderStatusColor(status: OrderStatus): string {
  switch (status) {
    case 'Delivered':
      return 'text-emerald-700';
    case 'Shipped':
    case 'Confirmed':
      return 'text-indigo-700';
    case 'Processing':
    case 'Pending':
      return 'text-amber-700';
    case 'Cancelled':
      return 'text-red-700';
  }
}

export function OrderStatusTimeline({ status }: { status: OrderStatus }) {
  if (status === 'Cancelled') {
    return (
      <div className="p-5 rounded-xl border border-red-200 bg-red-50/60 flex items-start gap-3">
        <XCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-red-800">Order Cancelled</p>
          <p className="text-sm text-red-700/90 mt-0.5">
            {STEP_DESCRIPTIONS.Cancelled}
          </p>
        </div>
      </div>
    );
  }

  const activeIndex = PIPELINE_STEPS.indexOf(status);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
        {PIPELINE_STEPS.map((step, index) => {
          const completed = index < activeIndex;
          const current = index === activeIndex;
          return (
            <div
              key={step}
              className={`p-4 rounded-xl border transition-colors ${
                current
                  ? 'border-indigo-600 bg-indigo-50/40'
                  : completed
                  ? 'border-slate-200 bg-white'
                  : 'border-slate-200/70 bg-slate-50/60 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  0{index + 1}
                </span>
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                    completed
                      ? 'bg-[#111318] text-white'
                      : current
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {completed ? <Check className="w-3.5 h-3.5" /> : index + 1}
                </span>
              </div>
              <p
                className={`text-sm font-semibold ${
                  current
                    ? 'text-indigo-700'
                    : completed
                    ? 'text-[#111318]'
                    : 'text-slate-500'
                }`}
              >
                {step}
              </p>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {STEP_DESCRIPTIONS[step]}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
