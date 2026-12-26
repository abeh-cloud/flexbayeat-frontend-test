// src/app/admin/dashboard/revenue/page.tsx
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  DollarSign,
  Percent,
  Truck,
  ShieldCheck,
  RotateCcw,
  Calendar,
  Loader2,
  ArrowRight,
  Wallet,
} from 'lucide-react';
import {
  useAdminPlatformRevenueQuery,
  type PlatformRevenueMetrics,
} from '@/features/Payment';

type PeriodKey = 'today' | 'thisWeek' | 'thisMonth' | 'allTime' | 'custom';

const PERIOD_TABS: { key: Exclude<PeriodKey, 'custom'>; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'thisWeek', label: 'This Week' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'allTime', label: 'All-Time' },
];

function fmtXAF(val: number | undefined): string {
  return `${Number(val ?? 0).toLocaleString('fr-FR')} XAF`;
}

export default function AdminPlatformRevenuePage() {
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodKey>('allTime');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const hasCustomDates = Boolean(startDate || endDate);

  const { data, isLoading, refetch } = useAdminPlatformRevenueQuery({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const activePeriodKey: PeriodKey = hasCustomDates ? 'custom' : selectedPeriod;

  const activeMetrics: PlatformRevenueMetrics | undefined =
    activePeriodKey === 'custom'
      ? data?.summary
      : data?.periods?.[
          activePeriodKey === 'today' ||
          activePeriodKey === 'thisWeek' ||
          activePeriodKey === 'thisMonth'
            ? activePeriodKey
            : 'allTime'
        ];

  const balances = data?.balances;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black tracking-tight text-zinc-950">
            Platform Revenue &amp; Earnings
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Money made by FlexBayEats across restaurant commissions, customer service fees, and delivery commissions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="px-3.5 py-2 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors self-start sm:self-auto"
        >
          Refresh
        </button>
      </div>

      {/* Period Tabs & Date Range Filter */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {PERIOD_TABS.map((tab) => {
            const active = !hasCustomDates && selectedPeriod === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  setSelectedPeriod(tab.key);
                }}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Calendar size={14} className="text-zinc-400" />
          <span className="font-semibold text-zinc-600">Custom range:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="bg-zinc-50 border border-zinc-200 rounded-lg px-2.5 py-1.5 text-zinc-700 focus:outline-none focus:border-amber-500"
          />
          <span className="text-zinc-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="bg-zinc-50 border border-zinc-200 rounded-lg px-2.5 py-1.5 text-zinc-700 focus:outline-none focus:border-amber-500"
          />
          {hasCustomDates && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 underline"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="py-20 flex items-center justify-center bg-white border border-zinc-200 rounded-xl">
          <Loader2 size={24} className="animate-spin text-amber-500" />
        </div>
      ) : (
        <>
          {/* Hero Net Platform Earnings Banner */}
          <div className="bg-zinc-900 text-white rounded-xl p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 border-b lg:border-b-0 lg:border-r border-zinc-800 pb-5 lg:pb-0 lg:pr-6">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-bold uppercase tracking-wider mb-3">
                <TrendingUp size={13} />
                Net Platform Earnings
              </div>
              <p className="text-3xl font-black tabular-nums text-white">
                {fmtXAF(activeMetrics?.netPlatformEarnings)}
              </p>
              <p className="text-xs text-zinc-400 mt-1.5">
                Actual money retained by FlexBayEats from{' '}
                <strong className="text-white">
                  {activeMetrics?.ordersCount ?? 0}
                </strong>{' '}
                paid order(s) after refunds.
              </p>
            </div>

            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-zinc-800/70 rounded-lg p-4">
                <div className="flex items-center justify-between text-zinc-400 mb-1.5">
                  <span className="text-[11px] font-bold uppercase">
                    Vendor Commissions
                  </span>
                  <Percent size={13} className="text-amber-400" />
                </div>
                <p className="text-lg font-bold tabular-nums text-white">
                  {fmtXAF(activeMetrics?.vendorCommissionsEarned)}
                </p>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Food subtotal: {fmtXAF(activeMetrics?.foodSubtotalVolume)}
                </p>
              </div>

              <div className="bg-zinc-800/70 rounded-lg p-4">
                <div className="flex items-center justify-between text-zinc-400 mb-1.5">
                  <span className="text-[11px] font-bold uppercase">
                    Service Fees
                  </span>
                  <DollarSign size={13} className="text-emerald-400" />
                </div>
                <p className="text-lg font-bold tabular-nums text-white">
                  {fmtXAF(activeMetrics?.serviceFeesEarned)}
                </p>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Platform checkout fees
                </p>
              </div>

              <div className="bg-zinc-800/70 rounded-lg p-4">
                <div className="flex items-center justify-between text-zinc-400 mb-1.5">
                  <span className="text-[11px] font-bold uppercase">
                    Delivery Commissions
                  </span>
                  <Truck size={13} className="text-sky-400" />
                </div>
                <p className="text-lg font-bold tabular-nums text-white">
                  {fmtXAF(activeMetrics?.deliveryCommissionsEarned)}
                </p>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Platform share on deliveries
                </p>
              </div>
            </div>
          </div>

          {/* Volume, Taxes & Refunds */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-zinc-200 rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Gross Order Volume (GMV)
              </p>
              <p className="text-xl font-bold text-zinc-900 mt-2 tabular-nums">
                {fmtXAF(activeMetrics?.grossOrderVolume)}
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Total paid by customers
              </p>
            </div>

            <div className="bg-white border border-zinc-200 rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Gross Platform Revenue
              </p>
              <p className="text-xl font-bold text-emerald-700 mt-2 tabular-nums">
                {fmtXAF(activeMetrics?.totalPlatformRevenue)}
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Before customer refunds
              </p>
            </div>

            <div className="bg-white border border-zinc-200 rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Taxes Collected
              </p>
              <p className="text-xl font-bold text-zinc-900 mt-2 tabular-nums">
                {fmtXAF(activeMetrics?.taxesCollected)}
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Order tax component
              </p>
            </div>

            <div className="bg-white border border-zinc-200 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Refunds Issued
                </p>
                <RotateCcw size={13} className="text-red-500" />
              </div>
              <p className="text-xl font-bold text-red-600 mt-2 tabular-nums">
                {fmtXAF(activeMetrics?.totalRefundsIssued)}
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Deducted from gross revenue
              </p>
            </div>
          </div>

          {/* 4-Period Comparison Table */}
          {data?.periods && (
            <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-zinc-100">
                <h2 className="text-sm font-bold text-zinc-900">
                  Revenue Comparison by Period
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    <tr>
                      <th className="px-6 py-3">Metric</th>
                      <th className="px-6 py-3 text-right">Today</th>
                      <th className="px-6 py-3 text-right">This Week</th>
                      <th className="px-6 py-3 text-right">This Month</th>
                      <th className="px-6 py-3 text-right">All-Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    <tr>
                      <td className="px-6 py-3 font-medium text-zinc-700">Paid Orders</td>
                      <td className="px-6 py-3 text-right tabular-nums">{data.periods.today.ordersCount}</td>
                      <td className="px-6 py-3 text-right tabular-nums">{data.periods.thisWeek.ordersCount}</td>
                      <td className="px-6 py-3 text-right tabular-nums">{data.periods.thisMonth.ordersCount}</td>
                      <td className="px-6 py-3 text-right font-semibold tabular-nums">{data.periods.allTime.ordersCount}</td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3 font-medium text-zinc-700">Gross Order Volume</td>
                      <td className="px-6 py-3 text-right tabular-nums">{fmtXAF(data.periods.today.grossOrderVolume)}</td>
                      <td className="px-6 py-3 text-right tabular-nums">{fmtXAF(data.periods.thisWeek.grossOrderVolume)}</td>
                      <td className="px-6 py-3 text-right tabular-nums">{fmtXAF(data.periods.thisMonth.grossOrderVolume)}</td>
                      <td className="px-6 py-3 text-right font-semibold tabular-nums">{fmtXAF(data.periods.allTime.grossOrderVolume)}</td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3 font-medium text-zinc-700">Vendor Commissions</td>
                      <td className="px-6 py-3 text-right tabular-nums">{fmtXAF(data.periods.today.vendorCommissionsEarned)}</td>
                      <td className="px-6 py-3 text-right tabular-nums">{fmtXAF(data.periods.thisWeek.vendorCommissionsEarned)}</td>
                      <td className="px-6 py-3 text-right tabular-nums">{fmtXAF(data.periods.thisMonth.vendorCommissionsEarned)}</td>
                      <td className="px-6 py-3 text-right font-semibold tabular-nums">{fmtXAF(data.periods.allTime.vendorCommissionsEarned)}</td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3 font-medium text-zinc-700">Service Fees</td>
                      <td className="px-6 py-3 text-right tabular-nums">{fmtXAF(data.periods.today.serviceFeesEarned)}</td>
                      <td className="px-6 py-3 text-right tabular-nums">{fmtXAF(data.periods.thisWeek.serviceFeesEarned)}</td>
                      <td className="px-6 py-3 text-right tabular-nums">{fmtXAF(data.periods.thisMonth.serviceFeesEarned)}</td>
                      <td className="px-6 py-3 text-right font-semibold tabular-nums">{fmtXAF(data.periods.allTime.serviceFeesEarned)}</td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3 font-medium text-zinc-700">Delivery Commissions</td>
                      <td className="px-6 py-3 text-right tabular-nums">{fmtXAF(data.periods.today.deliveryCommissionsEarned)}</td>
                      <td className="px-6 py-3 text-right tabular-nums">{fmtXAF(data.periods.thisWeek.deliveryCommissionsEarned)}</td>
                      <td className="px-6 py-3 text-right tabular-nums">{fmtXAF(data.periods.thisMonth.deliveryCommissionsEarned)}</td>
                      <td className="px-6 py-3 text-right font-semibold tabular-nums">{fmtXAF(data.periods.allTime.deliveryCommissionsEarned)}</td>
                    </tr>
                    <tr className="bg-emerald-50/50 font-bold text-emerald-900">
                      <td className="px-6 py-3.5">Net Platform Earnings</td>
                      <td className="px-6 py-3.5 text-right tabular-nums">{fmtXAF(data.periods.today.netPlatformEarnings)}</td>
                      <td className="px-6 py-3.5 text-right tabular-nums">{fmtXAF(data.periods.thisWeek.netPlatformEarnings)}</td>
                      <td className="px-6 py-3.5 text-right tabular-nums">{fmtXAF(data.periods.thisMonth.netPlatformEarnings)}</td>
                      <td className="px-6 py-3.5 text-right tabular-nums">{fmtXAF(data.periods.allTime.netPlatformEarnings)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Live Platform Balances & Liability Snapshot */}
          {balances && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link
                href="/admin/dashboard/escrow"
                className="bg-white border border-zinc-200 hover:border-amber-300 rounded-xl p-5 transition-colors group"
              >
                <div className="flex items-center justify-between text-zinc-500 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Active Escrow Held
                  </span>
                  <ShieldCheck size={16} className="text-amber-500" />
                </div>
                <p className="text-xl font-bold text-zinc-900 tabular-nums">
                  {fmtXAF(balances.activeEscrowHeld)}
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  Frozen in disputes: {fmtXAF(balances.frozenEscrowDisputed)}
                </p>
              </Link>

              <Link
                href="/admin/dashboard/payouts"
                className="bg-white border border-zinc-200 hover:border-amber-300 rounded-xl p-5 transition-colors group"
              >
                <div className="flex items-center justify-between text-zinc-500 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Pending Payout Queue
                  </span>
                  <Wallet size={16} className="text-blue-500" />
                </div>
                <p className="text-xl font-bold text-zinc-900 tabular-nums">
                  {fmtXAF(balances.pendingVendorPayouts + balances.pendingRiderPayouts)}
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  {balances.pendingVendorPayoutsCount} vendor &bull;{' '}
                  {balances.pendingRiderPayoutsCount} rider requests
                </p>
              </Link>

              <Link
                href="/admin/dashboard/financials"
                className="bg-white border border-zinc-200 hover:border-amber-300 rounded-xl p-5 transition-colors group"
              >
                <div className="flex items-center justify-between text-zinc-500 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Total Payouts Disbursed
                  </span>
                  <ArrowRight
                    size={16}
                    className="text-zinc-400 group-hover:text-amber-500 transition-colors"
                  />
                </div>
                <p className="text-xl font-bold text-zinc-900 tabular-nums">
                  {fmtXAF(balances.totalPayoutsDisbursed)}
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  Export full CSV reconciliation &rarr;
                </p>
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
