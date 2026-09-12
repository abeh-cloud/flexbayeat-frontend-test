// src/app/rider/dashboard/earnings/page.tsx
'use client';
import React, { useState } from 'react';
import {
  Wallet,
  TrendingUp,
  Banknote,
  DollarSign,
  Bike,
} from 'lucide-react';
import { useRiderProfileQuery } from '@/features/Rider/hooks/useRiderProfileQuery';
import {
  useEarningsSummaryQuery,
  useEarningsHistoryQuery,
  usePayoutsQuery,
} from '@/features/Rider/hooks/useRiderEarningsQuery';
import { useRiderMutation } from '@/features/Rider/hooks/useRiderMutation';
import { formatXAF } from '@/features/Rider/utils/format';
import {
  RiderBreadcrumbs,
  RiderBadge,
  RiderBtn,
  RiderBottomSheet,
  RiderCardSkeleton,
  RiderSkeleton,
} from '@/features/Rider/components/RiderUI';

const PAYOUT_STATES: Record<string, { label: string; variant: 'warning' | 'info' | 'success' | 'danger' | 'default' }> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  PROCESSING: { label: 'Processing', variant: 'info' },
  COMPLETED: { label: 'Completed', variant: 'success' },
  FAILED: { label: 'Failed', variant: 'danger' },
};

const EARNING_STATES: Record<string, { label: string; variant: 'warning' | 'success' | 'danger' | 'default' }> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  SETTLED: { label: 'Settled', variant: 'success' },
  CANCELLED: { label: 'Cancelled', variant: 'danger' },
};

function stateBadge(
  status: string | undefined,
  map: Record<string, { label: string; variant: any }>,
) {
  return map[status ?? ''] ?? { label: status ?? '—', variant: 'default' as const };
}

export default function EarningsPage() {
  const { riderProfile } = useRiderProfileQuery();
  const { data: summary, isLoading: loadingSummary } = useEarningsSummaryQuery();
  const { data: earningsHistory, isLoading: loadingHistory } = useEarningsHistoryQuery();
  const { data: payouts, isLoading: loadingPayouts } = usePayoutsQuery();
  const [payoutModal, setPayoutModal] = useState(false);

  const walletBalance = riderProfile?.wallet?.balance
    ? formatXAF(riderProfile.wallet.balance)
    : '—';

  const isLoading = loadingSummary || loadingHistory || loadingPayouts;

  return (
    <div>
      <RiderBreadcrumbs
        crumbs={[
          { label: 'Dashboard', href: '/rider/dashboard' },
          { label: 'Earnings' },
        ]}
      />

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-base font-semibold text-zinc-900">Earnings</h1>
          <p className="text-xs hidden md:block text-zinc-500 mt-0.5">
            Your delivery income and payout history
          </p>
        </div>
        <RiderBtn variant="primary" icon={Wallet} onClick={() => setPayoutModal(true)}>
          Request payout
        </RiderBtn>
      </div>

      {/* Summary stats — real API: totalEarnings, availableBalance, totalDeliveries, totalBonuses */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-7">
          <RiderSkeleton className="h-24" />
          <RiderSkeleton className="h-24" />
          <RiderSkeleton className="h-24" />
          <RiderSkeleton className="h-24" />
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-7">
          <StatTile
            label="Total earned"
            value={summary?.totalEarnings != null ? formatXAF(summary.totalEarnings) : '—'}
            icon={TrendingUp}
            iconBg="bg-emerald-50"
            iconColor="text-emerald-500"
          />
          <StatTile
            label="Available"
            value={summary?.availableBalance ? formatXAF(summary.availableBalance) : walletBalance}
            icon={Wallet}
            iconBg="bg-blue-50"
            iconColor="text-blue-500"
          />
          <StatTile
            label="Deliveries"
            value={String(summary?.totalDeliveries ?? riderProfile?.deliveries?.length ?? '—')}
            icon={Bike}
            iconBg="bg-purple-50"
            iconColor="text-purple-500"
          />
          <StatTile
            label="Bonuses"
            value={summary?.totalBonuses != null ? formatXAF(summary.totalBonuses) : '—'}
            icon={DollarSign}
            iconBg="bg-amber-50"
            iconColor="text-amber-500"
          />
        </div>
      )}

      {/* Earnings history */}
      <section className="mb-7">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Recent earnings
          </h2>
        </div>

        {loadingHistory ? (
          <div className="space-y-2">
            <RiderCardSkeleton />
            <RiderCardSkeleton />
            <RiderCardSkeleton />
          </div>
        ) : !earningsHistory || earningsHistory.length === 0 ? (
          <div className="bg-white border border-zinc-200/70 px-5 py-10 text-center">
            <DollarSign size={22} className="mx-auto text-zinc-300" />
            <p className="text-sm font-medium text-zinc-600 mt-2">No earnings yet</p>
            <p className="text-xs text-zinc-400 mt-1">
              Complete deliveries to see your earnings here
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {earningsHistory.map((entry) => {
              const badge = stateBadge(entry.status, EARNING_STATES);
              const isWithdrawal = entry.type === 'WITHDRAWAL';
              return (
                <div
                  key={entry.id ?? entry.deliveryId}
                  className="bg-white border border-zinc-200/70 px-4 py-3 flex items-center justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-zinc-800">
                      {entry.description ?? entry.type ?? 'Delivery'}
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {entry.createdAt
                        ? new Date(entry.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })
                        : '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <RiderBadge variant={badge.variant}>{badge.label}</RiderBadge>
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        isWithdrawal ? 'text-red-500' : 'text-emerald-600'
                      }`}
                    >
                      {isWithdrawal ? '-' : '+'}
                      {entry.amount ? formatXAF(entry.amount) : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Payouts */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Payout history
          </h2>
        </div>

        {loadingPayouts ? (
          <div className="space-y-2">
            <RiderCardSkeleton />
          </div>
        ) : !payouts || payouts.length === 0 ? (
          <div className="bg-white border border-zinc-200/70 px-5 py-10 text-center">
            <Banknote size={22} className="mx-auto text-zinc-300" />
            <p className="text-sm font-medium text-zinc-600 mt-2">No payouts yet</p>
            <p className="text-xs text-zinc-400 mt-1">
              Request a payout when you have accumulated earnings
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {payouts.map((p) => {
              const badge = stateBadge(p.status, PAYOUT_STATES);
              const ref = p.reference ?? (p.id ? `#${p.id.slice(-6).toUpperCase()}` : '—');
              return (
                <div
                  key={p.id}
                  className="bg-white border border-zinc-200/70 px-4 py-3 flex items-center justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-zinc-800">{ref}</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {p.requestedAt
                        ? new Date(p.requestedAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })
                        : '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <RiderBadge variant={badge.variant}>{badge.label}</RiderBadge>
                    <span className="text-sm font-semibold text-zinc-800 tabular-nums">
                      {p.amount ? formatXAF(p.amount) : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Payout request sheet */}
      <PayoutRequestSheet open={payoutModal} onClose={() => setPayoutModal(false)} />
    </div>
  );
}

// ── Stat tile ───────────────────────────────────────────────────────────────

function StatTile({
  label,
  value,
  icon: Icon,
  iconBg,
  iconColor,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}) {
  return (
    <div className="bg-white border border-zinc-200/70 px-4 py-3">
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-7 h-7 rounded-[3px] flex items-center justify-center ${iconBg}`}>
          <Icon size={12} className={iconColor} />
        </div>
        <span className="text-[11px] font-medium text-zinc-500">{label}</span>
      </div>
      <p className="text-lg font-semibold text-zinc-900 tabular-nums tracking-tight">{value}</p>
    </div>
  );
}

// ── Payout request sheet ────────────────────────────────────────────────────

function PayoutRequestSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { requestPayout, isRequestingPayout } = useRiderMutation();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const handleSubmit = () => {
    const num = parseFloat(amount);
    if (isNaN(num) || num <= 0) return;
    requestPayout(
      { amount: num, note: note.trim() || undefined },
      { onSuccess: onClose },
    );
  };

  return (
    <RiderBottomSheet open={open} onClose={onClose} title="Request Payout">
      <div className="space-y-4">
        <div>
          <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">
            Amount (XAF)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-400 font-medium">
              CFA
            </span>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full pl-12 pr-3 py-2.5 text-sm border border-zinc-200 rounded-[3px] focus:outline-none focus:border-amber-500 transition-colors text-zinc-800 placeholder:text-zinc-300"
              min={0}
              autoFocus
            />
          </div>
        </div>
        <div>
          <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">
            Note (optional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Withdrawal request"
            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-[3px] focus:outline-none focus:border-amber-500 transition-colors text-zinc-800 placeholder:text-zinc-400"
          />
        </div>
        <div className="flex items-center gap-2 pt-1">
          <RiderBtn
            variant="primary"
            icon={Wallet}
            onClick={handleSubmit}
            loading={isRequestingPayout}
            disabled={!amount || parseFloat(amount) <= 0}
            className="flex-1 justify-center"
          >
            Submit request
          </RiderBtn>
          <RiderBtn variant="ghost" onClick={onClose}>
            Cancel
          </RiderBtn>
        </div>
      </div>
    </RiderBottomSheet>
  );
}