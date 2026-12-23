
'use client';

import React from 'react';
import { useOrdersQuery } from '@/features/Buyer/hooks/useOrdersQuery';
import { useAddressesQuery } from '@/features/Addresses/hooks/useAddressesQuery';
import { Home, ShoppingCart, ChevronRight, Store } from 'lucide-react';
import { Order } from '@/features/Buyer/types/order.types';
import { format } from 'date-fns';
import Link from 'next/link';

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

// ── Stat card ────────────────────────────────────────────────────────────────

const StatCard = ({
  title,
  value,
  icon: Icon,
  bgColor = 'bg-zinc-50',
  textColor = 'text-zinc-900',
  iconColor = 'text-zinc-500',
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  bgColor?: string;
  textColor?: string;
  iconColor?: string;
}) => (
  <div className={`${bgColor} border border-zinc-200/70 px-5 py-4`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-[11px] font-medium text-zinc-500">{title}</p>
        <p className={`text-xl font-semibold ${textColor} mt-0.5 tabular-nums`}>{value}</p>
      </div>
      <div className={`w-9 h-9 rounded-[3px] flex items-center justify-center ${iconColor} bg-white/80`}>
        <Icon size={16} />
      </div>
    </div>
  </div>
);

// ── Profile completion ──────────────────────────────────────────────────────

const ProfileCompletionCard = ({ percentage }: { percentage: number }) => (
  <div className="bg-white border border-zinc-200/70 px-5 py-4">
    <p className="text-[11px] font-medium text-zinc-500 mb-2">Profile</p>
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 bg-zinc-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-emerald-500 rounded-full transition-all"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="text-sm font-semibold text-zinc-800 tabular-nums">{percentage}%</span>
    </div>
    <p className="text-[11px] text-zinc-400 mt-1.5">
      {percentage === 100
        ? "You're all set!"
        : 'Add a delivery address to complete your profile.'}
    </p>
  </div>
);

// ── Order card (replaces table rows) ─────────────────────────────────────────

const OrderCard = ({ order }: { order: Order }) => {
  const meta = statusMeta(order.status);
  const itemSummary = order.orderItems
    ? order.orderItems.map((i) => i.menuItemName).slice(0, 2).join(', ') +
      (order.orderItems.length > 2 ? ` +${order.orderItems.length - 2} more` : '')
    : '—';

  return (
    <Link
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
              <p className="text-[11px] text-zinc-500 mt-0.5 truncate">{itemSummary}</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-sm font-semibold text-zinc-800 tabular-nums">
              {parseFloat(order.total).toLocaleString('fr-FR')} XAF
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
};

// ── Main page ────────────────────────────────────────────────────────────────

export default function BuyerOverviewPage() {
  const { orders, isLoadingOrders } = useOrdersQuery();
  const { addresses, hasAddresses, isLoadingAddresses } = useAddressesQuery();

  const profileCompletion = hasAddresses ? 100 : 75;

  const sortedOrders = React.useMemo(() => {
    return [...orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [orders]);

  return (
    <div>
      <h1 className="text-base font-semibold text-zinc-900 mb-5">Overview</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <StatCard
          title="Orders"
          value={isLoadingOrders ? '…' : orders.length}
          icon={ShoppingCart}
          bgColor="bg-blue-50/50"
          textColor="text-blue-700"
          iconColor="text-blue-500"
        />
        <StatCard
          title="Addresses"
          value={isLoadingAddresses ? '…' : addresses.length}
          icon={Home}
          bgColor="bg-indigo-50/50"
          textColor="text-indigo-700"
          iconColor="text-indigo-500"
        />
        <ProfileCompletionCard percentage={profileCompletion} />
      </div>

      {/* Recent orders — cards instead of table */}
      <div>
        <div className="flex items-center justify-between mb-3 mt-10">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Recent orders
          </h2>
          {sortedOrders.length > 0 && (
            <Link
              href="/buyer/account/orders"
              className="text-[11px] font-medium text-amber-600 hover:text-amber-700"
            >
              View all
            </Link>
          )}
        </div>

        {isLoadingOrders ? (
          <div className="space-y-2">
            <div className="bg-white border border-zinc-200/70 px-4 py-5 animate-pulse" />
            <div className="bg-white border border-zinc-200/70 px-4 py-5 animate-pulse" />
          </div>
        ) : sortedOrders.length === 0 ? (
          <div className="bg-white border border-zinc-200/70 px-5 py-10 text-center">
            <ShoppingCart size={22} className="mx-auto text-zinc-300" />
            <p className="text-sm font-medium text-zinc-600 mt-2">No orders yet</p>
            <p className="text-xs text-zinc-400 mt-1">
              When you place an order, it&apos;ll show up here
            </p>
            <Link
              href="/restaurants"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 hover:text-amber-700"
            >
              Browse restaurants
              <ChevronRight size={12} />
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {sortedOrders.slice(0, 5).map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
