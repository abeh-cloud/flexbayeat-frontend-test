// src/app/rider/dashboard/earnings/page.tsx
'use client';
import React, { useState } from 'react';
import {
  Wallet,
  TrendingUp,
  Banknote,
  DollarSign,
  Bike,
  Clock,
  Smartphone,
} from 'lucide-react';
import { useRiderProfileQuery } from '@/features/Rider/hooks/useRiderProfileQuery';
import {
  useRiderWalletQuery,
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
import type { PayoutMethod } from '@/features/Rider/types';

type BadgeVariant = 'warning' | 'info' | 'success' | 'danger' | 'default';

const PAYOUT_STATES: Record<string, { label: string; variant: BadgeVariant }> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  PROCESSING: { label: 'Processing', variant: 'info' },
  COMPLETED: { label: 'Completed', variant: 'success' },
  FAILED: { label: 'Failed', variant: 'danger' },
};

const EARNING_STATES: Record<string, { label: string; variant: BadgeVariant }> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  SETTLED: { label: 'Settled', variant: 'success' },
  CANCELLED: { label: 'Cancelled', variant: 'danger' },
};

function stateBadge(
  status: string | undefined,
  map: Record<string, { label: string; variant: BadgeVariant }>,
) {
  return map[status ?? ''] ?? { label: status ?? '—', variant: 'default' as const };
}

export default function EarningsPage() {
  const { riderProfile } = useRiderProfileQuery();
  const { data: wallet, isLoading: loadingWallet } = useRiderWalletQuery();
  const { data: summary, isLoading: loadingSummary } = useEarningsSummaryQuery();
  const { data: earningsHistory, isLoading: loadingHistory } = useEarningsHistoryQuery();
  const { data: payouts, isLoading: loadingPayouts } = usePayoutsQuery();
  const [payoutModal, setPayoutModal] = useState(false);

  const availableBalanceNum =
    wallet?.balance ??
    (summary?.availableBalance != null ? Number(summary.availableBalance) : null) ??
    (riderProfile?.wallet?.balance != null ? Number(riderProfile.wallet.balance) : 0);

  const totalEarnedNum =
    wallet?.totalEarned ??
    (summary?.totalEarnings != null ? Number(summary.totalEarnings) : null);

  const totalPaidOutNum = wallet?.totalPaidOut ?? 0;
  const pendingPayoutsTotal = wallet?.pendingPayoutsTotal ?? 0;
  const minPayoutAmount = wallet?.minPayoutAmount ?? 1000;

  const isLoadingStats = loadingWallet || loadingSummary;

  return (
    <div>
      <RiderBreadcrumbs
        crumbs={[
          { label: 'Dashboard', href: '/rider/dashboard' },
          { label: 'Earnings & Wallet' },
        ]}
      />

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-base font-semibold text-zinc-900">Earnings &amp; Wallet</h1>
          <p className="text-xs hidden md:block text-zinc-500 mt-0.5">
            Your delivery wallet balance, earnings, and Mobile Money withdrawals
          </p>
        </div>
        <RiderBtn variant="primary" icon={Wallet} onClick={() => setPayoutModal(true)}>
          Withdraw funds
        </RiderBtn>
      </div>

      {/* Wallet & Earnings Summary stats */}
      {isLoadingStats ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-7">
          <RiderSkeleton className="h-24" />
          <RiderSkeleton className="h-24" />
          <RiderSkeleton className="h-24" />
          <RiderSkeleton className="h-24" />
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-7">
          <StatTile
            label="Available balance"
            value={formatXAF(availableBalanceNum)}
            subtitle={`Min withdrawal: ${formatXAF(minPayoutAmount)}`}
            icon={Wallet}
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
          />
          <StatTile
            label="Total earned"
            value={totalEarnedNum != null ? formatXAF(totalEarnedNum) : '—'}
            subtitle={`${summary?.totalDeliveries ?? riderProfile?.totalDeliveries ?? 0} deliveries`}
            icon={TrendingUp}
            iconBg="bg-blue-50"
            iconColor="text-blue-500"
          />
          <StatTile
            label="Total withdrawn"
            value={formatXAF(totalPaidOutNum)}
            subtitle={`${wallet?.completedPayoutsCount ?? 0} completed`}
            icon={Banknote}
            iconBg="bg-purple-50"
            iconColor="text-purple-500"
          />
          <StatTile
            label="Pending payouts"
            value={formatXAF(pendingPayoutsTotal)}
            subtitle={`${wallet?.pendingPayoutsCount ?? 0} in queue`}
            icon={Clock}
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
          <span className="text-[11px] text-zinc-400 flex items-center gap-1">
            <Bike size={12} />
            Delivery credits
          </span>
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
            {earningsHistory.map((entry, idx) => {
              const badge = stateBadge(entry.status, EARNING_STATES);
              const isWithdrawal = entry.type === 'WITHDRAWAL';
              const entryRecord = entry as unknown as {
                netEarning?: string | number;
                earnedAt?: string;
                delivery?: { order?: { orderNumber?: string } };
              };
              const displayAmount = entry.amount ?? entryRecord.netEarning;
              const displayDate = entry.createdAt ?? entryRecord.earnedAt;
              const orderLabel = entryRecord.delivery?.order?.orderNumber
                ? `Delivery #${entryRecord.delivery.order.orderNumber}`
                : entry.description ?? entry.type ?? 'Delivery Earning';

              return (
                <div
                  key={entry.id ?? entry.deliveryId ?? `earn-${idx}`}
                  className="bg-white border border-zinc-200/70 px-4 py-3 flex items-center justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-zinc-800">{orderLabel}</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {displayDate
                        ? new Date(displayDate).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {entry.status && (
                      <RiderBadge variant={badge.variant}>{badge.label}</RiderBadge>
                    )}
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        isWithdrawal ? 'text-red-500' : 'text-emerald-600'
                      }`}
                    >
                      {isWithdrawal ? '-' : '+'}
                      {displayAmount != null ? formatXAF(displayAmount) : '—'}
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
            Withdrawal history
          </h2>
        </div>

        {loadingPayouts ? (
          <div className="space-y-2">
            <RiderCardSkeleton />
          </div>
        ) : !payouts || payouts.length === 0 ? (
          <div className="bg-white border border-zinc-200/70 px-5 py-10 text-center">
            <Banknote size={22} className="mx-auto text-zinc-300" />
            <p className="text-sm font-medium text-zinc-600 mt-2">No withdrawals yet</p>
            <p className="text-xs text-zinc-400 mt-1">
              Request a Mobile Money payout when your wallet reaches {formatXAF(minPayoutAmount)}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {payouts.map((p, idx) => {
              const badge = stateBadge(p.status, PAYOUT_STATES);
              const ref =
                p.gatewayRef ??
                p.reference ??
                (p.id ? `#${p.id.slice(-6).toUpperCase()}` : '—');
              const dateStr = p.createdAt ?? p.requestedAt;
              const methodLabel = (p.method ?? p.paymentMethod ?? '')
                .replace(/_/g, ' ')
                .trim();

              return (
                <div
                  key={p.id ?? `payout-${idx}`}
                  className="bg-white border border-zinc-200/70 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-zinc-800">{ref}</p>
                      {methodLabel && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 bg-zinc-100 text-zinc-600 rounded-[2px]">
                          {methodLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {p.destinationAccount ? `${p.destinationAccount} · ` : ''}
                      {dateStr
                        ? new Date(dateStr).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <RiderBadge variant={badge.variant}>{badge.label}</RiderBadge>
                    <span className="text-sm font-semibold text-zinc-800 tabular-nums">
                      {p.amount != null ? formatXAF(p.amount) : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Payout request sheet */}
      <PayoutRequestSheet
        open={payoutModal}
        onClose={() => setPayoutModal(false)}
        availableBalance={availableBalanceNum}
        minPayoutAmount={minPayoutAmount}
        defaultPhone={riderProfile?.phoneNumber ?? ''}
      />
    </div>
  );
}

function StatTile({
  label,
  value,
  subtitle,
  icon: Icon,
  iconBg,
  iconColor,
}: {
  label: string;
  value: string;
  subtitle?: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}) {
  return (
    <div className="bg-white border border-zinc-200/70 px-4 py-3">
      <div className="flex items-center gap-2 mb-2">
        <div
          className={`w-7 h-7 rounded-[3px] flex items-center justify-center ${iconBg}`}
        >
          <Icon size={12} className={iconColor} />
        </div>
        <span className="text-[11px] font-medium text-zinc-500">{label}</span>
      </div>
      <p className="text-lg font-semibold text-zinc-900 tabular-nums tracking-tight">
        {value}
      </p>
      {subtitle && <p className="text-[11px] text-zinc-400 mt-0.5">{subtitle}</p>}
    </div>
  );
}

function PayoutRequestSheet({
  open,
  onClose,
  availableBalance,
  minPayoutAmount,
  defaultPhone,
}: {
  open: boolean;
  onClose: () => void;
  availableBalance: number;
  minPayoutAmount: number;
  defaultPhone: string;
}) {
  const { requestPayout, isRequestingPayout } = useRiderMutation();
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PayoutMethod>('MTN_MOBILE_MONEY');
  const [accountNumber, setAccountNumber] = useState(defaultPhone);

  const parsedAmount = parseFloat(amount);
  const isAmountValid =
    Number.isFinite(parsedAmount) &&
    parsedAmount >= minPayoutAmount &&
    parsedAmount <= availableBalance;
  const cleanPhone = accountNumber.trim();
  const canSubmit = isAmountValid && cleanPhone.length >= 9 && !isRequestingPayout;

  const handleSubmit = () => {
    if (!canSubmit) return;
    requestPayout(
      {
        amount: parsedAmount,
        method,
        accountNumber: cleanPhone,
      },
      {
        onSuccess: () => {
          setAmount('');
          onClose();
        },
      },
    );
  };

  return (
    <RiderBottomSheet open={open} onClose={onClose} title="Withdraw Wallet Funds">
      <div className="space-y-4">
        <div className="bg-zinc-50 border border-zinc-200/80 rounded-[3px] px-3 py-2.5 flex items-center justify-between text-xs">
          <span className="text-zinc-500">Available balance</span>
          <span className="font-bold text-emerald-700 tabular-nums">
            {formatXAF(availableBalance)}
          </span>
        </div>

        {/* Method selector */}
        <div>
          <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">
            Payout Method
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: 'MTN_MOBILE_MONEY', label: 'MTN Mobile Money' },
                { value: 'ORANGE_MONEY', label: 'Orange Money' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setMethod(opt.value)}
                className={`px-3 py-2.5 text-xs font-semibold border rounded-[3px] text-left transition-colors ${
                  method === opt.value
                    ? 'border-amber-500 bg-amber-50 text-amber-900'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Account Number */}
        <div>
          <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">
            Mobile Money Number
          </label>
          <div className="relative">
            <Smartphone
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="tel"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="e.g. 670000000"
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-zinc-200 rounded-[3px] focus:outline-none focus:border-amber-500 transition-colors text-zinc-800 placeholder:text-zinc-300"
            />
          </div>
        </div>

        {/* Amount */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Amount (XAF)
            </label>
            {availableBalance >= minPayoutAmount && (
              <button
                type="button"
                onClick={() => setAmount(String(availableBalance))}
                className="text-[11px] font-semibold text-amber-600 hover:text-amber-700"
              >
                Withdraw max
              </button>
            )}
          </div>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-400 font-medium">
              CFA
            </span>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={String(minPayoutAmount)}
              className="w-full pl-12 pr-3 py-2.5 text-sm border border-zinc-200 rounded-[3px] focus:outline-none focus:border-amber-500 transition-colors text-zinc-800 placeholder:text-zinc-300"
              min={minPayoutAmount}
              max={availableBalance}
            />
          </div>
          {amount && Number.isFinite(parsedAmount) && parsedAmount < minPayoutAmount && (
            <p className="text-xs text-red-500 mt-1">
              Minimum withdrawal is {formatXAF(minPayoutAmount)}.
            </p>
          )}
          {amount && Number.isFinite(parsedAmount) && parsedAmount > availableBalance && (
            <p className="text-xs text-red-500 mt-1">
              Amount exceeds your available balance ({formatXAF(availableBalance)}).
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <RiderBtn
            variant="primary"
            icon={Wallet}
            onClick={handleSubmit}
            loading={isRequestingPayout}
            disabled={!canSubmit}
            className="flex-1 justify-center"
          >
            Submit withdrawal
          </RiderBtn>
          <RiderBtn variant="ghost" onClick={onClose} disabled={isRequestingPayout}>
            Cancel
          </RiderBtn>
        </div>
      </div>
    </RiderBottomSheet>
  );
}
