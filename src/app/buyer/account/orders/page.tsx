// src/app/(main)/buyer/account/orders/page.tsx
'use client';
import Link from 'next/link';
import { ShoppingBag, Store, ChevronRight } from 'lucide-react';
import { useOrdersQuery } from '@/features/Buyer/hooks/useOrdersQuery';
import { format } from 'date-fns';

// ── Status helpers ───────────────────────────────────────────────────────────

const STATUS_META: Record<string, { label: string; dot: string }> = {
  PENDING: { label: 'Pending', dot: 'bg-amber-400' },
  RIDER_ASSIGNED: { label: 'Rider assigned', dot: 'bg-blue-400' },
  ACCEPTED: { label: 'Accepted', dot: 'bg-blue-400' },
  PREPARING: { label: 'Preparing', dot: 'bg-blue-500' },
  READY_FOR_PICKUP: { label: 'Ready for pickup', dot: 'bg-emerald-400' },
  READY: { label: 'Ready', dot: 'bg-emerald-400' },
  OUT_FOR_DELIVERY: { label: 'Out for delivery', dot: 'bg-emerald-500' },
  DELIVERED: { label: 'Delivered', dot: 'bg-emerald-600' },
  REJECTED: { label: 'Rejected', dot: 'bg-red-400' },
  CANCELLED: { label: 'Cancelled', dot: 'bg-red-400' },
};

function statusMeta(status: string | undefined) {
  return STATUS_META[status ?? ''] ?? { label: status ?? '—', dot: 'bg-zinc-300' };
}

function formatPrice(value: string): string {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString('fr-FR') : value;
}

const BuyerOrdersPage = () => {
  const { orders, hasOrders, isLoadingOrders, isErrorOrders, refetchOrders } = useOrdersQuery();

  if (isLoadingOrders) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-24 bg-zinc-100 animate-pulse" />
        ))}
      </div>
    );
  }

  if (isErrorOrders) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-sm text-zinc-500">Couldn&apos;t load your orders right now.</p>
        <button
          onClick={() => refetchOrders()}
          className="mt-3 px-4 py-2 text-sm font-semibold border border-zinc-300 text-zinc-700 hover:border-zinc-500 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!hasOrders) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
        <ShoppingBag size={32} className="text-zinc-300" />
        <p className="mt-3 text-sm text-zinc-500">No orders yet — start shopping to see them here.</p>
        <Link
          href="/restaurants"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 hover:text-amber-700"
        >
          Browse restaurants
          <ChevronRight size={12} />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8">
      <h1 className="text-base font-semibold text-zinc-900 mb-5">Your Orders</h1>

      <div className="space-y-2">
        {orders.map((order) => {
          const meta = statusMeta(order.status);
          const itemsSummary = order.orderItems
            ? order.orderItems.map((i) => i.menuItemName).slice(0, 2).join(', ') +
              (order.orderItems.length > 2 ? ` +${order.orderItems.length - 2} more` : '')
            : '—';

          return (
            <Link
              key={order.id}
              href={`/buyer/account/orders/${order.id}`}
              className="block bg-white border border-zinc-200/70 hover:border-zinc-300 transition-colors"
            >
              <div className="px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Vendor logo or placeholder */}
                    {order.vendorProfile?.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={order.vendorProfile.logoUrl}
                        alt={order.vendorProfile.businessName}
                        className="w-9 h-9 rounded-[3px] object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 bg-amber-50 rounded-[3px] flex items-center justify-center shrink-0">
                        <Store size={15} className="text-amber-500" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-800 truncate">
                        {order.vendorProfile?.businessName ?? 'Restaurant'}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5 truncate">{itemsSummary}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-zinc-800 tabular-nums">
                      {formatPrice(order.total)} XAF
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {format(new Date(order.createdAt), 'MMM d')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-zinc-100">
                  <div className="flex items-center gap-2">
                    <span className={`inline-block w-1.5 h-1.5 rounded-full ${meta.dot} shrink-0`} />
                    <span className="text-[11px] font-medium text-zinc-500">{meta.label}</span>
                    <span className="text-[11px] text-zinc-300">·</span>
                    <span className="text-[11px] text-zinc-400">#{order.orderNumber?.slice(-6).toUpperCase()}</span>
                  </div>
                  <ChevronRight size={13} className="text-zinc-300" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default BuyerOrdersPage;