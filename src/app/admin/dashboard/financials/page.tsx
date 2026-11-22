// src/app/admin/dashboard/financials/page.tsx
'use client';
import { useState } from 'react';
import {
  Download,
  Calendar,
  DollarSign,
  TrendingUp,
  CreditCard,
  RotateCcw,
  ShieldCheck,
  Percent,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdminReconciliationQuery, paymentFetchEngine } from '@/features/Payment';

export default function AdminFinancialsPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  const { data } = useAdminReconciliationQuery({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const metrics = data?.metrics;

  const handleDownloadCsv = async () => {
    try {
      setIsDownloading(true);
      const blob = await paymentFetchEngine.downloadReconciliationCsv({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });

      // Trigger browser download
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reconciliation-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('CSV report downloaded successfully');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      toast.error('Failed to download CSV report', { description: msg });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black tracking-tight text-neutral-950">
            Financial Reconciliation & Revenue
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Platform gross merchandise volume, escrow turnover, fees, and disbursement audit.
          </p>
        </div>

        <button
          onClick={handleDownloadCsv}
          disabled={isDownloading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider bg-neutral-950 hover:bg-neutral-800 text-white rounded-[2px] transition-colors disabled:opacity-50 self-start sm:self-auto"
        >
          <Download size={14} />
          {isDownloading ? 'Exporting…' : 'Export CSV Spreadsheet'}
        </button>
      </div>

      {/* Date Filter Bar */}
      <div className="bg-white border border-neutral-200 p-4 rounded-[2px] flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-xs">
          <Calendar size={14} className="text-neutral-400" />
          <span className="font-semibold text-neutral-700">Period:</span>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="text-xs bg-neutral-50 border border-neutral-200 rounded-[2px] px-2.5 py-1.5 focus:outline-hidden focus:border-neutral-950"
          />
          <span className="text-xs text-neutral-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="text-xs bg-neutral-50 border border-neutral-200 rounded-[2px] px-2.5 py-1.5 focus:outline-hidden focus:border-neutral-950"
          />
        </div>

        {(startDate || endDate) && (
          <button
            onClick={() => {
              setStartDate('');
              setEndDate('');
            }}
            className="text-xs font-semibold text-neutral-500 hover:text-neutral-800 underline"
          >
            Reset Dates
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 p-4 rounded-[2px] space-y-1">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Volume (GMV)</span>
            <DollarSign size={15} className="text-neutral-500" />
          </div>
          <p className="text-2xl font-black text-neutral-900 tabular-nums">
            {metrics ? Number(metrics.totalPaymentsVolume).toLocaleString('fr-FR') : '0'} <span className="text-xs font-semibold text-neutral-400">XAF</span>
          </p>
          <p className="text-[11px] text-neutral-500">
            {metrics?.successfulPaymentsCount ?? 0} successful transactions
          </p>
        </div>

        <div className="bg-white border border-neutral-200 p-4 rounded-[2px] space-y-1">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Net Platform Margin</span>
            <TrendingUp size={15} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700 tabular-nums">
            {metrics ? Number(metrics.netPlatformMargin).toLocaleString('fr-FR') : '0'} <span className="text-xs font-semibold text-neutral-400">XAF</span>
          </p>
          <p className="text-[11px] text-emerald-800 font-medium">Net platform commission</p>
        </div>

        <div className="bg-white border border-neutral-200 p-4 rounded-[2px] space-y-1">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Escrow Locked</span>
            <ShieldCheck size={15} className="text-amber-500" />
          </div>
          <p className="text-2xl font-black text-neutral-900 tabular-nums">
            {metrics ? Number(metrics.activeEscrowHeld).toLocaleString('fr-FR') : '0'} <span className="text-xs font-semibold text-neutral-400">XAF</span>
          </p>
          <p className="text-[11px] text-amber-700 font-medium">Held awaiting confirmation</p>
        </div>

        <div className="bg-white border border-neutral-200 p-4 rounded-[2px] space-y-1">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Disbursed</span>
            <CreditCard size={15} className="text-blue-500" />
          </div>
          <p className="text-2xl font-black text-neutral-900 tabular-nums">
            {metrics ? Number(metrics.totalPayoutsDisbursed).toLocaleString('fr-FR') : '0'} <span className="text-xs font-semibold text-neutral-400">XAF</span>
          </p>
          <p className="text-[11px] text-blue-700 font-medium">Vendor and rider payouts</p>
        </div>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-neutral-200 p-4 rounded-[2px] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-700">Total Refunds Issued</span>
            <RotateCcw size={14} className="text-red-500" />
          </div>
          <p className="text-xl font-bold text-neutral-900 tabular-nums">
            {metrics ? Number(metrics.totalRefundsIssued).toLocaleString('fr-FR') : '0'} XAF
          </p>
          <p className="text-[11px] text-neutral-500">
            Deducted from escrow before disbursement for customer compensation.
          </p>
        </div>

        <div className="bg-white border border-neutral-200 p-4 rounded-[2px] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-700">Estimated Gateway Fees</span>
            <Percent size={14} className="text-neutral-500" />
          </div>
          <p className="text-xl font-bold text-neutral-900 tabular-nums">
            {metrics ? Number(metrics.estimatedGatewayFees).toLocaleString('fr-FR') : '0'} XAF
          </p>
          <p className="text-[11px] text-neutral-500">
            Processing overhead paid to Mobile Money providers (Fapshi / MTN / Orange).
          </p>
        </div>
      </div>
    </div>
  );
}
