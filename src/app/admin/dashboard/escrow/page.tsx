// src/app/admin/dashboard/escrow/page.tsx
'use client';
import { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  RotateCcw,
  AlertTriangle,
  Search,
  X,
  CreditCard,
} from 'lucide-react';
import {
  useAdminEscrowQuery,
  usePaymentMutation,
  EscrowStatusBadge,
  EscrowRecord,
} from '@/features/Payment';

export default function AdminEscrowPage() {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchOrder, setSearchOrder] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<EscrowRecord | null>(null);
  const [modalAction, setModalAction] = useState<'refund' | 'override' | null>(null);

  // Refund Form State
  const [refundAmount, setRefundAmount] = useState<string>('');
  const [refundReason, setRefundReason] = useState('');
  const [isFullRefund, setIsFullRefund] = useState(true);

  // Manual Override Form State
  const [overrideMethod, setOverrideMethod] = useState<'MTN_MOBILE_MONEY' | 'ORANGE_MONEY'>('MTN_MOBILE_MONEY');
  const [overrideRef, setOverrideRef] = useState('');
  const [overrideNotes, setOverrideNotes] = useState('Manual verification override by Admin');

  const { data, isLoading, refetch } = useAdminEscrowQuery({
    status: statusFilter || undefined,
  });

  const { adminRefundAsync, isAdminRefunding, manualOverrideAsync, isOverriding } =
    usePaymentMutation();

  const summary = data?.summary;
  const escrows = data?.escrows || [];

  const filteredEscrows = escrows.filter((e) => {
    if (!searchOrder) return true;
    const q = searchOrder.toLowerCase();
    return (
      e.order?.orderNumber?.toLowerCase().includes(q) ||
      e.order?.vendorProfile?.businessName?.toLowerCase().includes(q) ||
      e.order?.buyerProfile?.user?.firstName?.toLowerCase().includes(q)
    );
  });

  const handleOpenRefund = (record: EscrowRecord) => {
    setSelectedRecord(record);
    setRefundAmount(String(record.amount || ''));
    setRefundReason('Item missing from order');
    setIsFullRefund(true);
    setModalAction('refund');
  };

  const handleOpenOverride = (record: EscrowRecord) => {
    setSelectedRecord(record);
    setOverrideRef(`ADMIN-OVERRIDE-${Date.now().toString().slice(-6)}`);
    setModalAction('override');
  };

  const handleProcessRefund = async () => {
    if (!selectedRecord) return;
    try {
      await adminRefundAsync({
        orderId: selectedRecord.order.orderNumber,
        payload: {
          amount: isFullRefund ? undefined : Number(refundAmount),
          reason: refundReason,
          isFullRefund,
          locale: 'fr',
        },
      });
      setModalAction(null);
      refetch();
    } catch {
      // toast shown in mutation
    }
  };

  const handleProcessOverride = async () => {
    if (!selectedRecord) return;
    try {
      await manualOverrideAsync({
        orderId: selectedRecord.order.orderNumber,
        payload: {
          method: overrideMethod,
          transactionReference: overrideRef,
          notes: overrideNotes,
          locale: 'fr',
        },
      });
      setModalAction(null);
      refetch();
    } catch {
      // toast shown in mutation
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div>
        <h1 className="text-xl font-black tracking-tight text-neutral-950">Escrow & Secure Funds</h1>
        <p className="text-xs text-neutral-500 mt-0.5">
          Audit and manage buyer payments securely held in escrow pending order confirmation.
        </p>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 p-4 rounded-[2px] space-y-1">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Escrow Held</span>
            <Lock size={15} className="text-amber-500" />
          </div>
          <p className="text-2xl font-black text-neutral-900 tabular-nums">
            {summary ? Number(summary.activeEscrowBalance).toLocaleString('fr-FR') : '0'} <span className="text-xs font-semibold text-neutral-400">XAF</span>
          </p>
          <p className="text-[11px] text-amber-700 font-medium">
            {summary?.activeEscrowCount ?? 0} active orders secured
          </p>
        </div>

        <div className="bg-white border border-neutral-200 p-4 rounded-[2px] space-y-1">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Released Escrow</span>
            <ShieldCheck size={15} className="text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-neutral-900 tabular-nums">
            {summary ? Number(summary.releasedEscrowTotal).toLocaleString('fr-FR') : '0'} <span className="text-xs font-semibold text-neutral-400">XAF</span>
          </p>
          <p className="text-[11px] text-emerald-700 font-medium">
            {summary?.releasedEscrowCount ?? 0} orders settled
          </p>
        </div>

        <div className="bg-white border border-neutral-200 p-4 rounded-[2px] space-y-1">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Refunded</span>
            <RotateCcw size={15} className="text-blue-500" />
          </div>
          <p className="text-2xl font-black text-neutral-900 tabular-nums">
            {summary ? Number(summary.refundedEscrowTotal).toLocaleString('fr-FR') : '0'} <span className="text-xs font-semibold text-neutral-400">XAF</span>
          </p>
          <p className="text-[11px] text-blue-700 font-medium">
            {summary?.refundedEscrowCount ?? 0} refunds processed
          </p>
        </div>

        <div className="bg-white border border-neutral-200 p-4 rounded-[2px] space-y-1">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Frozen / In Dispute</span>
            <AlertTriangle size={15} className="text-red-500" />
          </div>
          <p className="text-2xl font-black text-neutral-900 tabular-nums">
            {summary ? Number(summary.frozenEscrowTotal).toLocaleString('fr-FR') : '0'} <span className="text-xs font-semibold text-neutral-400">XAF</span>
          </p>
          <p className="text-[11px] text-red-700 font-medium">
            {summary?.frozenEscrowCount ?? 0} locked disputes
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-neutral-200 p-3.5 rounded-[2px] flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchOrder}
            onChange={(e) => setSearchOrder(e.target.value)}
            placeholder="Search by order #, restaurant, or buyer..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-[2px] focus:outline-hidden focus:border-neutral-950 focus:bg-white transition-colors"
          />
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {['', 'HELD', 'RELEASED', 'REFUNDED', 'FROZEN'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1 text-xs font-semibold rounded-[2px] transition-colors shrink-0 ${
                statusFilter === status
                  ? 'bg-neutral-950 text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {status === '' ? 'All Escrows' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Escrow Table */}
      <div className="bg-white border border-neutral-200 rounded-[2px] overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-neutral-400 space-y-2">
            <div className="h-4 w-40 bg-neutral-100 animate-pulse mx-auto rounded-[2px]" />
            <div className="h-3 w-60 bg-neutral-100 animate-pulse mx-auto rounded-[2px]" />
          </div>
        ) : filteredEscrows.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500">
            No escrow records found for the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 uppercase tracking-wider font-semibold text-[10px]">
                <tr>
                  <th className="px-4 py-3">Order Number</th>
                  <th className="px-4 py-3">Vendor</th>
                  <th className="px-4 py-3">Buyer</th>
                  <th className="px-4 py-3">Escrow Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Held Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredEscrows.map((e) => (
                  <tr key={e.id} className="hover:bg-neutral-50/60 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-neutral-900">
                      {e.order?.orderNumber}
                    </td>
                    <td className="px-4 py-3 font-medium text-neutral-800">
                      {e.order?.vendorProfile?.businessName || '—'}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {e.order?.buyerProfile?.user?.firstName || 'Customer'}
                      {e.order?.buyerProfile?.user?.phone ? ` (${e.order.buyerProfile.user.phone})` : ''}
                    </td>
                    <td className="px-4 py-3 font-bold text-neutral-900 tabular-nums">
                      {Number(e.amount).toLocaleString('fr-FR')} XAF
                    </td>
                    <td className="px-4 py-3">
                      <EscrowStatusBadge status={e.status} size="sm" />
                    </td>
                    <td className="px-4 py-3 text-neutral-500">
                      {e.heldAt ? new Date(e.heldAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      {e.status === 'HELD' && (
                        <>
                          <button
                            onClick={() => handleOpenRefund(e)}
                            className="px-2 py-1 text-[11px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-[2px] transition-colors"
                          >
                            Refund
                          </button>
                          <button
                            onClick={() => handleOpenOverride(e)}
                            className="px-2 py-1 text-[11px] font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-[2px] transition-colors"
                          >
                            Mark Paid
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Admin Refund Modal */}
      {modalAction === 'refund' && selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-neutral-200 shadow-xl rounded-[2px] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-red-600 flex items-center gap-2">
                <RotateCcw size={16} />
                Issue Escrow Refund
              </h3>
              <button onClick={() => setModalAction(null)} className="text-neutral-400 hover:text-neutral-700">
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-neutral-600">
              Order: <span className="font-mono font-bold text-neutral-900">{selectedRecord.order?.orderNumber}</span> (Held in Escrow: {Number(selectedRecord.amount).toLocaleString('fr-FR')} XAF)
            </p>

            <div className="space-y-3">
              <div className="flex items-center gap-4 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    checked={isFullRefund}
                    onChange={() => setIsFullRefund(true)}
                    name="refundType"
                  />
                  <span className="font-semibold text-neutral-800">100% Full Refund</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    checked={!isFullRefund}
                    onChange={() => setIsFullRefund(false)}
                    name="refundType"
                  />
                  <span className="font-semibold text-neutral-800">Partial Refund</span>
                </label>
              </div>

              {!isFullRefund && (
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-neutral-600">Refund Amount (XAF)</label>
                  <input
                    type="number"
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(e.target.value)}
                    max={Number(selectedRecord.amount)}
                    className="w-full text-xs bg-white border border-neutral-300 rounded-[2px] p-2 focus:outline-hidden focus:border-neutral-950 font-mono"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-neutral-600">Reason for Refund</label>
                <textarea
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  rows={2}
                  className="w-full text-xs bg-white border border-neutral-300 rounded-[2px] p-2 focus:outline-hidden focus:border-neutral-950 resize-none"
                  placeholder="Specify reason..."
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setModalAction(null)}
                className="px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900"
              >
                Cancel
              </button>
              <button
                onClick={handleProcessRefund}
                disabled={isAdminRefunding}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-red-600 hover:bg-red-700 text-white rounded-[2px] transition-colors disabled:opacity-50"
              >
                {isAdminRefunding ? 'Processing Refund…' : 'Confirm Escrow Refund'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Override Modal */}
      {modalAction === 'override' && selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-neutral-200 shadow-xl rounded-[2px] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-2">
                <CreditCard size={16} className="text-amber-500" />
                Manual Payment Override
              </h3>
              <button onClick={() => setModalAction(null)} className="text-neutral-400 hover:text-neutral-700">
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-neutral-600">
              Manually mark order <span className="font-mono font-bold text-neutral-900">{selectedRecord.order?.orderNumber}</span> as paid (e.g. for cash counter settlements or missed callbacks).
            </p>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-neutral-600">Payment Medium</label>
                <select
                  value={overrideMethod}
                  onChange={(e) => setOverrideMethod(e.target.value as 'MTN_MOBILE_MONEY' | 'ORANGE_MONEY')}
                  className="w-full text-xs bg-white border border-neutral-300 rounded-[2px] p-2 focus:outline-hidden focus:border-neutral-950"
                >
                  <option value="MTN_MOBILE_MONEY">MTN Mobile Money</option>
                  <option value="ORANGE_MONEY">Orange Money</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-neutral-600">Transaction Reference</label>
                <input
                  type="text"
                  value={overrideRef}
                  onChange={(e) => setOverrideRef(e.target.value)}
                  className="w-full text-xs bg-white border border-neutral-300 rounded-[2px] p-2 focus:outline-hidden focus:border-neutral-950 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-neutral-600">Internal Notes</label>
                <input
                  type="text"
                  value={overrideNotes}
                  onChange={(e) => setOverrideNotes(e.target.value)}
                  className="w-full text-xs bg-white border border-neutral-300 rounded-[2px] p-2 focus:outline-hidden focus:border-neutral-950"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setModalAction(null)}
                className="px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900"
              >
                Cancel
              </button>
              <button
                onClick={handleProcessOverride}
                disabled={isOverriding}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-neutral-950 hover:bg-neutral-800 text-white rounded-[2px] transition-colors disabled:opacity-50"
              >
                {isOverriding ? 'Saving Override…' : 'Record Payment Override'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
