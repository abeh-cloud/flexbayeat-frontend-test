'use client';
import React, { useState } from 'react';
import {
  Wallet,
  TrendingUp,
  Banknote,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Smartphone,
  X,
  ArrowUpRight,
} from 'lucide-react';
import {
  useVendorWalletQuery,
  useVendorPayoutsQuery,
  useVendorPayoutMutation,
} from '@/features/vendor/hooks/useAnalyticsQuery';
import { useVendorProfileQuery } from '@/features/vendor/hooks/useVendorProfileQuery';
import type { VendorPayoutMethod } from '@/features/vendor/types/analytics.types';

export default function VendorEarningsWalletPage() {
  const { vendorProfile } = useVendorProfileQuery();
  const { data: wallet, isLoading: loadingWallet, refetch: refetchWallet } =
    useVendorWalletQuery();
  const [page, setPage] = useState(1);
  const { data: payoutData, isLoading: loadingPayouts, refetch: refetchPayouts } =
    useVendorPayoutsQuery(page, 20);
  const payoutMutation = useVendorPayoutMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<VendorPayoutMethod>('MTN_MOBILE_MONEY');
  const [accountNumber, setAccountNumber] = useState('');

  const availableBalance = wallet?.balance ?? 0;
  const minPayoutAmount = wallet?.minPayoutAmount ?? 1000;
  const payouts = payoutData?.payouts ?? [];
  const totalPages = payoutData?.totalPages ?? 1;

  const openWithdrawModal = () => {
    if (!accountNumber && vendorProfile?.phone) {
      setAccountNumber(vendorProfile.phone);
    }
    setModalOpen(true);
  };

  const parsedAmount = parseFloat(amount);
  const isAmountValid =
    Number.isFinite(parsedAmount) &&
    parsedAmount >= minPayoutAmount &&
    parsedAmount <= availableBalance;
  const cleanAccount = accountNumber.trim();
  const canSubmit =
    isAmountValid && cleanAccount.length >= 9 && !payoutMutation.isPending;

  const handleRequestWithdrawal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    payoutMutation.mutate(
      {
        amount: parsedAmount,
        method,
        accountNumber: cleanAccount,
      },
      {
        onSuccess: () => {
          setAmount('');
          setModalOpen(false);
        },
      },
    );
  };

  return (
    <div className="p-6 lg:p-8 bg-stone-50 min-h-full space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-800">Wallet &amp; Payouts</h1>
          <p className="text-sm text-stone-500 mt-1">
            Manage your restaurant wallet balance and withdraw funds directly to Mobile Money.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              refetchWallet();
              refetchPayouts();
            }}
            className="px-3.5 py-2 text-xs font-semibold text-stone-600 bg-white border border-stone-200 rounded-lg hover:bg-stone-100 transition-colors"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={openWithdrawModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider bg-amber-500 hover:bg-amber-600 text-white rounded-lg transition-colors shadow-xs"
          >
            <ArrowUpRight size={15} />
            Withdraw Funds
          </button>
        </div>
      </div>

      {/* Wallet KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-stone-200/80">
          <div className="flex items-center justify-between">
            <div className="p-2.5 rounded-lg bg-emerald-600 text-white">
              <Wallet size={18} />
            </div>
            {loadingWallet && <Loader2 size={18} className="animate-spin text-stone-300" />}
          </div>
          <p className="text-2xl font-bold text-stone-900 mt-4 tabular-nums">
            {loadingWallet ? '...' : `${availableBalance.toLocaleString()} XAF`}
          </p>
          <p className="text-sm font-semibold text-stone-600 mt-1">Available Balance</p>
          <p className="text-xs text-stone-400 mt-1">
            Minimum withdrawal: {minPayoutAmount.toLocaleString()} XAF
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-stone-200/80">
          <div className="p-2.5 rounded-lg bg-blue-600 text-white w-fit">
            <TrendingUp size={18} />
          </div>
          <p className="text-2xl font-bold text-stone-900 mt-4 tabular-nums">
            {loadingWallet
              ? '...'
              : `${Number(wallet?.totalEarned ?? 0).toLocaleString()} XAF`}
          </p>
          <p className="text-sm font-semibold text-stone-600 mt-1">Total Net Earned</p>
          <p className="text-xs text-stone-400 mt-1">
            Credited from released escrow orders
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-stone-200/80">
          <div className="p-2.5 rounded-lg bg-amber-500 text-white w-fit">
            <Clock size={18} />
          </div>
          <p className="text-2xl font-bold text-stone-900 mt-4 tabular-nums">
            {loadingWallet
              ? '...'
              : `${Number(wallet?.pendingPayoutsTotal ?? 0).toLocaleString()} XAF`}
          </p>
          <p className="text-sm font-semibold text-stone-600 mt-1">Pending Withdrawals</p>
          <p className="text-xs text-stone-400 mt-1">
            {wallet?.pendingPayoutsCount ?? 0} request
            {(wallet?.pendingPayoutsCount ?? 0) !== 1 ? 's' : ''} awaiting disbursement
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-stone-200/80">
          <div className="p-2.5 rounded-lg bg-violet-600 text-white w-fit">
            <Banknote size={18} />
          </div>
          <p className="text-2xl font-bold text-stone-900 mt-4 tabular-nums">
            {loadingWallet
              ? '...'
              : `${Number(wallet?.totalPaidOut ?? 0).toLocaleString()} XAF`}
          </p>
          <p className="text-sm font-semibold text-stone-600 mt-1">Total Paid Out</p>
          <p className="text-xs text-stone-400 mt-1">
            {wallet?.completedPayoutsCount ?? 0} completed payout
            {(wallet?.completedPayoutsCount ?? 0) !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {/* Payout History Table */}
      <div className="bg-white rounded-xl shadow-sm border border-stone-200/80 overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-stone-800">Withdrawal History</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Track all Mobile Money payout requests from your restaurant wallet.
            </p>
          </div>
          <span className="text-xs font-medium text-stone-500">
            {payoutData?.total ?? 0} total
          </span>
        </div>

        {loadingPayouts ? (
          <div className="py-16 flex items-center justify-center">
            <Loader2 size={24} className="animate-spin text-stone-300" />
          </div>
        ) : payouts.length === 0 ? (
          <div className="py-16 text-center px-4">
            <Banknote size={28} className="mx-auto text-stone-300 mb-2" />
            <p className="text-sm font-semibold text-stone-700">No withdrawals yet</p>
            <p className="text-xs text-stone-500 mt-1">
              Click &ldquo;Withdraw Funds&rdquo; when your balance reaches{' '}
              {minPayoutAmount.toLocaleString()} XAF.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Method</th>
                  <th className="px-6 py-3">Account</th>
                  <th className="px-6 py-3">Reference</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {payouts.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/70 transition-colors">
                    <td className="px-6 py-3.5 text-xs text-stone-600">
                      {new Date(p.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-6 py-3.5 text-xs font-semibold text-stone-700">
                      {p.method ? p.method.replace(/_/g, ' ') : 'MOBILE MONEY'}
                    </td>
                    <td className="px-6 py-3.5 text-xs font-mono text-stone-700">
                      {p.destinationAccount || '—'}
                    </td>
                    <td className="px-6 py-3.5 text-xs font-mono text-stone-500">
                      {p.gatewayRef || `#${p.id.slice(-8).toUpperCase()}`}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide ${
                          p.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : p.status === 'FAILED'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {p.status === 'COMPLETED' ? (
                          <CheckCircle2 size={11} />
                        ) : p.status === 'FAILED' ? (
                          <XCircle size={11} />
                        ) : (
                          <Clock size={11} />
                        )}
                        {p.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right font-bold text-stone-900 tabular-nums">
                      {Number(p.amount).toLocaleString()} {p.currency || 'XAF'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-6 py-3.5 border-t border-stone-100 flex items-center justify-between text-xs">
            <span className="text-stone-500">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 font-semibold border border-stone-200 rounded-md disabled:opacity-40 hover:bg-stone-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 font-semibold border border-stone-200 rounded-md disabled:opacity-40 hover:bg-stone-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Withdraw Funds Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div
            className="bg-white rounded-xl shadow-xl border border-stone-200 max-w-md w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-stone-900">
                Request Wallet Withdrawal
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRequestWithdrawal} className="p-6 space-y-4">
              <div className="bg-emerald-50 border border-emerald-200/80 rounded-lg px-4 py-3 flex items-center justify-between text-xs">
                <span className="text-emerald-800 font-medium">Available to withdraw</span>
                <span className="text-sm font-bold text-emerald-900 tabular-nums">
                  {availableBalance.toLocaleString()} XAF
                </span>
              </div>

              {/* Payout Method */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 block mb-1.5">
                  Payout Method
                </label>
                <div className="grid grid-cols-2 gap-2.5">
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
                      className={`px-3 py-2.5 text-xs font-bold rounded-lg border text-left transition-colors ${
                        method === opt.value
                          ? 'border-amber-500 bg-amber-50 text-amber-900'
                          : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Destination Account */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 block mb-1.5">
                  Mobile Money Account Number
                </label>
                <div className="relative">
                  <Smartphone
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
                  />
                  <input
                    type="tel"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="e.g. 670000000"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-500 text-stone-800"
                    required
                  />
                </div>
              </div>

              {/* Amount */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Amount (XAF)
                  </label>
                  {availableBalance >= minPayoutAmount && (
                    <button
                      type="button"
                      onClick={() => setAmount(String(availableBalance))}
                      className="text-xs font-semibold text-amber-600 hover:text-amber-700"
                    >
                      Withdraw Max
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min={minPayoutAmount}
                  max={availableBalance}
                  placeholder={String(minPayoutAmount)}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-500 text-stone-800 tabular-nums"
                  required
                />
                {amount && Number.isFinite(parsedAmount) && parsedAmount < minPayoutAmount && (
                  <p className="text-xs text-red-500 mt-1">
                    Minimum withdrawal is {minPayoutAmount.toLocaleString()} XAF.
                  </p>
                )}
                {amount && Number.isFinite(parsedAmount) && parsedAmount > availableBalance && (
                  <p className="text-xs text-red-500 mt-1">
                    Amount exceeds your available balance ({availableBalance.toLocaleString()} XAF).
                  </p>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={payoutMutation.isPending}
                  className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="px-5 py-2 text-xs font-bold uppercase tracking-wider bg-amber-500 hover:bg-amber-600 text-white rounded-lg disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  {payoutMutation.isPending && (
                    <Loader2 size={13} className="animate-spin" />
                  )}
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
