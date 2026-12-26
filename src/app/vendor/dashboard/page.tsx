'use client';
import React from 'react';
import Link from 'next/link';
import {
  Clock,
  DollarSign,
  Loader2,
  Package,
  Star,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useVendorProfileQuery } from '@/features/vendor/hooks/useVendorProfileQuery';
import { useAnalyticsQuery } from '@/features/vendor/hooks/useAnalyticsQuery';
import {
  useActiveOrdersQuery,
  useOrderHistoryQuery,
} from '@/features/vendor/hooks/useOrdersQuery';
import { Order } from '@/features/vendor/types/orders.types';
import { format } from 'date-fns';

const StatCard = ({
  icon: Icon,
  title,
  value,
  description,
  isLoading,
  color = 'bg-amber-500',
  href,
}: {
  icon: React.ElementType;
  title: string;
  value: string | number;
  description: string;
  isLoading?: boolean;
  color?: string;
  href?: string;
}) => {
  const card = (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-stone-200/80 hover:border-amber-300 transition-colors h-full">
      <div className="flex items-start justify-between">
        <div className={`p-3 rounded-md ${color}`}>
          <Icon size={22} className="text-white" />
        </div>
        {isLoading && <Loader2 size={20} className="animate-spin text-stone-400" />}
      </div>
      <div className="mt-4">
        <p className="text-2xl font-bold text-stone-800 tabular-nums">
          {isLoading ? '...' : value}
        </p>
        <h3 className="text-sm font-semibold text-stone-500 mt-1">{title}</h3>
        <p className="text-xs text-stone-400 mt-2">{description}</p>
      </div>
    </div>
  );
  return href ? <Link href={href}>{card}</Link> : card;
};

const RecentOrderRow = ({ order }: { order: Order }) => (
  <div className="flex items-center justify-between py-3 px-1">
    <div className="flex items-center gap-3">
      <div className="p-2 bg-stone-100 rounded-md">
        <Package size={18} className="text-stone-500" />
      </div>
      <div>
        <p className="text-sm font-semibold text-stone-700">
          Order #{order.orderNumber?.slice(-6)}
        </p>
        <p className="text-xs text-stone-500">
          {order.orderItems?.length || 0} item(s) &bull;{' '}
          {format(new Date(order.createdAt), 'MMM d, h:mm a')}
        </p>
      </div>
    </div>
    <div className="text-right">
      <p className="text-sm font-bold text-stone-800 tabular-nums">
        {Number(order.subtotal ?? order.total).toLocaleString()} XAF
      </p>
      <span className="text-xs font-semibold capitalize px-2 py-1 rounded-full bg-amber-100 text-amber-700">
        {order.status.toLowerCase().replace(/_/g, ' ')}
      </span>
    </div>
  </div>
);

export default function VendorOverviewPage() {
  const { vendorProfile, isLoadingVendorProfile } = useVendorProfileQuery();
  const { analytics, isLoadingAnalytics } = useAnalyticsQuery();
  const { activeOrders, isLoadingActiveOrders } = useActiveOrdersQuery();
  const { orderHistory, isLoadingHistory } = useOrderHistoryQuery();

  const totalOrders =
    analytics?.totalOrdersCount ??
    (activeOrders?.length || 0) + (orderHistory?.length || 0);
  const walletBalance =
    analytics?.wallet?.balance ?? vendorProfile?.wallet?.balance ?? 0;
  const todayEarnings = analytics?.todayEarnings ?? 0;
  const todayOrdersCount = analytics?.todayOrdersCount ?? 0;

  const isLoading =
    isLoadingVendorProfile || isLoadingActiveOrders || isLoadingHistory;

  return (
    <div className="p-6 lg:p-8 bg-stone-50 min-h-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-stone-800">
            Welcome back, {vendorProfile?.businessName || '...'}!
          </h1>
          <p className="text-stone-500 mt-1">
            Here&apos;s a snapshot of your restaurant sales and net earnings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/vendor/dashboard/earnings"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider bg-stone-900 hover:bg-stone-800 text-white rounded-md transition-colors"
          >
            <Wallet size={14} />
            Withdraw Funds
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          icon={DollarSign}
          title="Wallet Balance"
          value={`${Number(walletBalance).toLocaleString()} XAF`}
          description="Available net earnings to withdraw"
          isLoading={isLoadingVendorProfile && isLoadingAnalytics}
          color="bg-emerald-600"
          href="/vendor/dashboard/earnings"
        />
        <StatCard
          icon={TrendingUp}
          title="Today's Net Earnings"
          value={`${Number(todayEarnings).toLocaleString()} XAF`}
          description={`${todayOrdersCount} delivered order${todayOrdersCount !== 1 ? 's' : ''} today`}
          isLoading={isLoadingAnalytics}
          color="bg-amber-500"
          href="/vendor/dashboard/analytic"
        />
        <StatCard
          icon={Clock}
          title="Active Orders"
          value={activeOrders?.length || 0}
          description={`${totalOrders} delivered all-time`}
          isLoading={isLoading}
          color="bg-blue-500"
          href="/vendor/dashboard/orders"
        />
        <StatCard
          icon={Star}
          title="Average Rating"
          value={parseFloat(vendorProfile?.averageRating || '0').toFixed(1)}
          description={`${vendorProfile?.totalReviews || 0} reviews`}
          isLoading={isLoadingVendorProfile}
          color="bg-indigo-500"
        />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        {/* Recent Active Orders */}
        <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-sm border border-stone-200/80">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-stone-800">Active Orders</h3>
            <Link
              href="/vendor/dashboard/orders"
              className="text-sm font-semibold text-amber-600 hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="divide-y divide-stone-100">
            {isLoadingActiveOrders ? (
              <div className="flex justify-center items-center h-48">
                <Loader2 size={24} className="animate-spin text-stone-400" />
              </div>
            ) : activeOrders && activeOrders.length > 0 ? (
              activeOrders.slice(0, 5).map((order) => (
                <RecentOrderRow key={order.id} order={order} />
              ))
            ) : (
              <div className="text-center py-10">
                <p className="text-sm text-stone-500">No active orders right now.</p>
              </div>
            )}
          </div>
        </div>

        {/* Top Dishes Today / All-Time */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-stone-200/80">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-stone-800">Top Dish Sales</h3>
            <Link
              href="/vendor/dashboard/analytic"
              className="text-sm font-semibold text-amber-600 hover:underline"
            >
              Full analytics
            </Link>
          </div>
          {isLoadingAnalytics ? (
            <div className="flex justify-center items-center h-48">
              <Loader2 size={24} className="animate-spin text-stone-400" />
            </div>
          ) : (analytics?.dishSales?.length ?? 0) > 0 ? (
            <div className="divide-y divide-stone-100">
              {analytics!.dishSales.slice(0, 5).map((dish) => (
                <div
                  key={dish.menuItemId}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-800 truncate">
                      {dish.menuItemName}
                    </p>
                    <p className="text-xs text-stone-500">
                      {dish.quantitySold} sold &bull; Gross{' '}
                      {dish.grossSales.toLocaleString()} XAF
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-emerald-700 tabular-nums">
                      {dish.netEarnings.toLocaleString()} XAF
                    </p>
                    <p className="text-[10px] text-stone-400 uppercase font-semibold">
                      Net earned
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <p className="text-sm text-stone-500">
                Dish sales will appear here once orders are delivered.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
