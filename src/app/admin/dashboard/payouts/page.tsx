// src/app/admin/dashboard/payouts/page.tsx
'use client';
import { useState } from 'react';
import { CheckCircle2, Clock, X, Send, User, Store } from 'lucide-react';
import { useAdminPayoutsQuery, usePaymentMutation, PayoutRecord } from '@/features/Payment';

export default function AdminPayoutsPage() {
  const [typeFilter, setTypeFilter] = useState<'vendor' | 'rider'>('vendor');
  const [statusFilter, setStatusFilter] = useState<string>('PENDING');
  const [selectedPayout, setSelectedPayout] = useState<PayoutRecord | null>(null);

  // Disburse Modal State
  const [gatewayRef, setGatewayRef] = useState('');
  const [notes, setNotes] = useState('Disbursed via Mobile Money bulk transfer');

  const { data, isLoading, refetch } = useAdminPayoutsQuery({
    type: typeFilter,
    status: statusFilter || undefined,
  });

  const { processPayoutAsync, isProcessingPayout } = usePaymentMutation();
  const payouts = data?.payouts || [];

  const handleOpenDisburse = (payout: PayoutRecord) => {
    setSelectedPayout(payout);
    setGatewayRef(`DISBURSE-MOMO-${payout.id.slice(-6).toUpperCase()}`);
    setNotes('Disbursed via MTN Mobile Money API');
  };

  const handleProcessDisburse = async () => {
    if (!selectedPayout) return;
    try {
      await processPayoutAsync({
        payoutId: selectedPayout.id,
        gatewayRef,
        notes,
      });
      setSelectedPayout(null);
      refetch();
    } catch {
      // toast shown in mutation
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div>
        <h1 className="text-xl font-black tracking-tight text-neutral-950">Disbursements & Payout Queue</h1>
        <p className="text-xs text-neutral-500 mt-0.5">
          Review, approve, and disburse wallet earnings to restaurant vendors and delivery riders.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white border border-neutral-200 p-3 rounded-[2px]">
        {/* Vendor vs Rider Toggle */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          <button
            onClick={() => setTypeFilter('vendor')}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-[2px] transition-colors ${
              typeFilter === 'vendor'
                ? 'bg-neutral-950 text-white'
                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
            }`}
          >
            <Store size={13} />
            Vendor Payouts
          </button>
          <button
            onClick={() => setTypeFilter('rider')}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-[2px] transition-colors ${
              typeFilter === 'rider'
                ? 'bg-neutral-950 text-white'
                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
            }`}
          >
            <User size={13} />
            Rider Payouts
          </button>
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
          {['PENDING', 'COMPLETED', ''].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1 text-xs font-semibold rounded-[2px] transition-colors ${
                statusFilter === status
                  ? 'bg-amber-500 text-neutral-950'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {status === '' ? 'All' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Payouts Table */}
      <div className="bg-white border border-neutral-200 rounded-[2px] overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-neutral-400 space-y-2">
            <div className="h-4 w-40 bg-neutral-100 animate-pulse mx-auto rounded-[2px]" />
            <div className="h-3 w-60 bg-neutral-100 animate-pulse mx-auto rounded-[2px]" />
          </div>
        ) : payouts.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500">
            No payouts found in the queue for this criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 uppercase tracking-wider font-semibold text-[10px]">
                <tr>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Requested</th>
                  <th className="px-4 py-3">Gateway Ref</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {payouts.map((p) => {
                  const recipientName =
                    typeFilter === 'vendor'
                      ? p.vendorProfile?.businessName || 'Restaurant Vendor'
                      : `${p.riderProfile?.user?.firstName || ''} ${p.riderProfile?.user?.lastName || ''}`.trim() || 'Rider';
                  const phone =
                    typeFilter === 'vendor'
                      ? p.vendorProfile?.phone || '—'
                      : p.riderProfile?.user?.phone || '—';

                  return (
                    <tr key={p.id} className="hover:bg-neutral-50/60 transition-colors">
                      <td className="px-4 py-3 font-bold text-neutral-900">{recipientName}</td>
                      <td className="px-4 py-3 text-neutral-600 font-mono">{phone}</td>
                      <td className="px-4 py-3 font-bold text-neutral-900 tabular-nums">
                        {Number(p.amount).toLocaleString('fr-FR')} XAF
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-[2px] ${
                            p.status === 'COMPLETED'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {p.status === 'COMPLETED' ? (
                            <CheckCircle2 size={11} className="text-emerald-600" />
                          ) : (
                            <Clock size={11} className="text-amber-600" />
                          )}
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-neutral-500">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-neutral-600">
                        {p.gatewayRef || '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {p.status === 'PENDING' && (
                          <button
                            onClick={() => handleOpenDisburse(p)}
                            className="px-3 py-1 text-xs font-bold uppercase tracking-wider bg-neutral-950 hover:bg-neutral-800 text-white rounded-[2px] transition-colors"
                          >
                            Disburse
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Disburse Modal */}
      {selectedPayout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-neutral-200 shadow-xl rounded-[2px] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-2">
                <Send size={15} className="text-amber-500" />
                Process Payout Disbursement
              </h3>
              <button onClick={() => setSelectedPayout(null)} className="text-neutral-400 hover:text-neutral-700">
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-neutral-600">
              Disburse <strong className="text-neutral-900">{Number(selectedPayout.amount).toLocaleString('fr-FR')} XAF</strong> to wallet recipient.
            </p>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-neutral-600">Gateway Transaction Reference</label>
                <input
                  type="text"
                  value={gatewayRef}
                  onChange={(e) => setGatewayRef(e.target.value)}
                  className="w-full text-xs bg-white border border-neutral-300 rounded-[2px] p-2 focus:outline-hidden focus:border-neutral-950 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-neutral-600">Disbursement Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs bg-white border border-neutral-300 rounded-[2px] p-2 focus:outline-hidden focus:border-neutral-950"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedPayout(null)}
                className="px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900"
              >
                Cancel
              </button>
              <button
                onClick={handleProcessDisburse}
                disabled={isProcessingPayout}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-neutral-950 hover:bg-neutral-800 text-white rounded-[2px] transition-colors disabled:opacity-50"
              >
                {isProcessingPayout ? 'Processing…' : 'Confirm Disbursement'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
