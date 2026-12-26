'use client';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Loader2,
  Percent,
  Wallet,
  UtensilsCrossed,
} from 'lucide-react';
import { useAnalyticsQuery } from '@/features/vendor/hooks/useAnalyticsQuery';
import { useOrderHistoryQuery } from '@/features/vendor/hooks/useOrdersQuery';
import { useCategoriesQuery } from '@/features/vendor/hooks/useMenuQuery';
import { format, subDays } from 'date-fns';

type AnalyticsPeriod = 'today' | 'allTime';
type TrendRange = '7d' | '30d' | '90d';

const StatCard = ({
  icon: Icon,
  title,
  value,
  subtitle,
  isLoading,
  color = 'bg-amber-500',
}: {
  icon: React.ElementType;
  title: string;
  value: string | number;
  subtitle?: string;
  isLoading?: boolean;
  color?: string;
}) => (
  <div className="bg-white p-5 rounded-xl shadow-sm border border-stone-200/80">
    <div className="flex justify-between items-start">
      <div className={`p-2.5 rounded-lg ${color}`}>
        <Icon size={19} className="text-white" />
      </div>
      {isLoading && <Loader2 size={20} className="animate-spin text-stone-300" />}
    </div>
    <div className="mt-4">
      <p className="text-2xl font-bold text-stone-800 tabular-nums">
        {isLoading ? '...' : value}
      </p>
      <h3 className="text-sm font-semibold text-stone-600 mt-1">{title}</h3>
      {subtitle && <p className="text-xs text-stone-400 mt-1">{subtitle}</p>}
    </div>
  </div>
);

const CHART_COLORS = ['#10b981', '#f59e0b', '#6366f1', '#ec4899', '#0ea5e9'];

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}

const CustomTooltip = ({ active, payload, label }: TooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/95 backdrop-blur-sm p-3 rounded-lg shadow-lg border border-stone-200/80">
        <p className="text-xs font-bold text-stone-700">{label}</p>
        <p className="text-xs font-semibold text-emerald-700 mt-0.5">
          Net Earnings: {Number(payload[0].value).toLocaleString()} XAF
        </p>
      </div>
    );
  }
  return null;
};

export default function VendorAnalyticsPage() {
  const [period, setPeriod] = useState<AnalyticsPeriod>('allTime');
  const [trendRange, setTrendRange] = useState<TrendRange>('30d');

  const { analytics, isLoadingAnalytics } = useAnalyticsQuery();
  const { orderHistory, isLoadingHistory } = useOrderHistoryQuery();
  const { allItems, isLoadingCategories } = useCategoriesQuery();

  const commissionRate = analytics?.commissionRate ?? 0.15;
  const commissionPct = Math.round(commissionRate * 100);

  const isToday = period === 'today';
  const activeOrdersCount = isToday
    ? (analytics?.todayOrdersCount ?? 0)
    : (analytics?.totalOrdersCount ?? 0);
  const activeGrossSales = isToday
    ? (analytics?.todayGrossSales ?? 0)
    : (analytics?.totalGrossSales ?? 0);
  const activeCommission = isToday
    ? (analytics?.todayPlatformCommission ?? 0)
    : (analytics?.totalPlatformCommission ?? 0);
  const activeNetEarnings = isToday
    ? (analytics?.todayEarnings ?? 0)
    : (analytics?.totalEarnings ?? 0);
  const activeDishSales = useMemo(
    () =>
      (isToday ? analytics?.todayDishSales : analytics?.dishSales) ?? [],
    [isToday, analytics],
  );

  const trendChartData = useMemo(() => {
    const days = { '7d': 7, '30d': 30, '90d': 90 }[trendRange];
    const startDate = subDays(new Date(), days);
    const relevantOrders = orderHistory.filter(
      (o) => new Date(o.createdAt) >= startDate && o.status === 'DELIVERED',
    );

    const dailyNet: Record<string, number> = {};
    for (let i = 0; i < days; i++) {
      const date = format(subDays(new Date(), i), 'MMM d');
      dailyNet[date] = 0;
    }

    relevantOrders.forEach((order) => {
      const date = format(new Date(order.createdAt), 'MMM d');
      const foodSubtotal = Number(order.subtotal ?? order.total ?? 0);
      const net = Math.round(foodSubtotal * (1 - commissionRate) * 100) / 100;
      dailyNet[date] = (dailyNet[date] || 0) + net;
    });

    return Object.entries(dailyNet)
      .map(([date, netEarnings]) => ({ date, netEarnings }))
      .reverse();
  }, [orderHistory, trendRange, commissionRate]);

  const topDishesChart = useMemo(
    () =>
      activeDishSales.slice(0, 5).map((d) => ({
        name:
          d.menuItemName.length > 16
            ? `${d.menuItemName.slice(0, 15)}…`
            : d.menuItemName,
        netEarnings: d.netEarnings,
      })),
    [activeDishSales],
  );

  const isLoading = isLoadingAnalytics || isLoadingHistory || isLoadingCategories;

  return (
    <div className="p-6 lg:p-8 bg-stone-50 min-h-full space-y-8">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-800">
            Sales &amp; Net Earnings Analytics
          </h1>
          <p className="text-stone-500 mt-1 text-sm">
            Real food sales excluding delivery/tax fees, with your {commissionPct}% platform commission deducted.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Period switch */}
          <div className="flex items-center gap-1 bg-white rounded-lg p-1 border border-stone-200/80 shadow-sm">
            {(
              [
                { key: 'today', label: 'Today' },
                { key: 'allTime', label: 'All-Time' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                onClick={() => setPeriod(opt.key)}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-md transition-colors ${
                  period === opt.key
                    ? 'bg-amber-500 text-white'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Link
            href="/vendor/dashboard/earnings"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider bg-stone-900 hover:bg-stone-800 text-white rounded-lg transition-colors"
          >
            <Wallet size={14} />
            Wallet ({Number(analytics?.wallet?.balance ?? 0).toLocaleString()} XAF)
          </Link>
        </div>
      </header>

      {/* Primary KPIs from GET /vendor/analytics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard
          icon={TrendingUp}
          title={isToday ? "Today's Net Earnings" : 'Total Net Earnings'}
          value={`${activeNetEarnings.toLocaleString()} XAF`}
          subtitle="Net restaurant earnings credited to wallet"
          isLoading={isLoadingAnalytics}
          color="bg-emerald-600"
        />
        <StatCard
          icon={DollarSign}
          title={isToday ? "Today's Gross Food Sales" : 'Total Gross Food Sales'}
          value={`${activeGrossSales.toLocaleString()} XAF`}
          subtitle="Food subtotal (excludes delivery & taxes)"
          isLoading={isLoadingAnalytics}
          color="bg-amber-500"
        />
        <StatCard
          icon={Percent}
          title="Platform Commission"
          value={`${activeCommission.toLocaleString()} XAF`}
          subtitle={`${commissionPct}% commission rate`}
          isLoading={isLoadingAnalytics}
          color="bg-violet-600"
        />
        <StatCard
          icon={ShoppingBag}
          title={isToday ? "Today's Delivered Orders" : 'Delivered Orders'}
          value={activeOrdersCount.toLocaleString()}
          subtitle={`Wallet paid out: ${Number(analytics?.wallet?.totalPaidOut ?? 0).toLocaleString()} XAF`}
          isLoading={isLoadingAnalytics}
          color="bg-blue-600"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Net Earnings Trend */}
        <div className="lg:col-span-3 bg-white p-6 rounded-xl shadow-sm border border-stone-200/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-bold text-stone-800">
              Daily Net Earnings Trend
            </h3>
            <div className="flex items-center gap-1 bg-stone-100 rounded-md p-0.5 self-start">
              {(['7d', '30d', '90d'] as TrendRange[]).map((range) => (
                <button
                  key={range}
                  onClick={() => setTrendRange(range)}
                  className={`px-2.5 py-1 text-xs font-bold rounded transition-colors ${
                    trendRange === range
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  {range.replace('d', 'D')}
                </button>
              ))}
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={trendChartData}
                margin={{ top: 5, right: 20, left: -10, bottom: 5 }}
              >
                <defs>
                  <linearGradient id="colorNetEarnings" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11 }}
                  stroke="#a8a29e"
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="#a8a29e"
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => `${(val as number) / 1000}k`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="netEarnings"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#colorNetEarnings)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Dishes by Net Earnings */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-stone-200/80">
          <h3 className="text-base font-bold text-stone-800 mb-4">
            Top Dishes by Net Earnings ({isToday ? 'Today' : 'All-Time'})
          </h3>
          {topDishesChart.length === 0 ? (
            <div className="h-72 flex flex-col items-center justify-center text-stone-400 text-center px-4">
              <UtensilsCrossed size={24} className="mb-2 opacity-50" />
              <p className="text-sm font-medium text-stone-500">
                No delivered dish sales for this period yet.
              </p>
            </div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topDishesChart}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11 }}
                    stroke="#a8a29e"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val) => `${(val as number) / 1000}k`}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 11 }}
                    stroke="#57534e"
                    axisLine={false}
                    tickLine={false}
                    width={95}
                  />
                  <Tooltip cursor={{ fill: '#f5f5f4' }} />
                  <Bar dataKey="netEarnings" radius={[0, 4, 4, 0]}>
                    {topDishesChart.map((_, index) => (
                      <Cell
                        key={`dish-cell-${index}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Per-Dish Sales & Net Earnings Breakdown Table */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-stone-200/80">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-stone-800">
              Dish Sales Breakdown ({isToday ? 'Today' : 'All-Time'})
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Quantity sold, gross food revenue, platform commission, and net restaurant earnings per menu item.
            </p>
          </div>
          <span className="text-xs font-semibold text-stone-500">
            {activeDishSales.length} dish{activeDishSales.length !== 1 ? 'es' : ''}
          </span>
        </div>

        {isLoading ? (
          <div className="h-40 flex items-center justify-center">
            <Loader2 size={24} className="animate-spin text-stone-300" />
          </div>
        ) : activeDishSales.length === 0 ? (
          <div className="py-12 text-center text-sm text-stone-500">
            No dish sales recorded for {isToday ? 'today' : 'your restaurant'} yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="py-3 px-3">Dish</th>
                  <th className="py-3 px-3 text-right">Qty Sold</th>
                  <th className="py-3 px-3 text-right">Gross Sales</th>
                  <th className="py-3 px-3 text-right">
                    Platform Fee ({commissionPct}%)
                  </th>
                  <th className="py-3 px-3 text-right">Net Earnings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {activeDishSales.map((dish) => {
                  const matchedItem = allItems.find(
                    (i) => i.id === dish.menuItemId || i.name === dish.menuItemName,
                  );
                  return (
                    <tr
                      key={dish.menuItemId}
                      className="hover:bg-stone-50/80 transition-colors"
                    >
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <div className="relative w-10 h-10 rounded-lg bg-stone-100 shrink-0 overflow-hidden flex items-center justify-center">
                            {matchedItem?.imageUrl ? (
                              <Image
                                src={matchedItem.imageUrl}
                                alt={dish.menuItemName}
                                fill
                                sizes="40px"
                                unoptimized
                                className="object-cover"
                              />
                            ) : (
                              <UtensilsCrossed size={15} className="text-stone-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-800 truncate">
                              {dish.menuItemName}
                            </p>
                            {matchedItem && (
                              <p className="text-xs text-stone-400">
                                Unit price: {Number(matchedItem.price).toLocaleString()} XAF
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-stone-700 tabular-nums">
                        {dish.quantitySold}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-stone-700 tabular-nums">
                        {dish.grossSales.toLocaleString()} XAF
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-amber-700 tabular-nums">
                        -{dish.platformCommission.toLocaleString()} XAF
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-emerald-700 tabular-nums">
                        {dish.netEarnings.toLocaleString()} XAF
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
