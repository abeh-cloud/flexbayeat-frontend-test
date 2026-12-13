"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { API_ROUTES } from "@/lib/endpoints";
import { toast } from "sonner";
import {
  CheckCircle2,
  Download,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";

interface EscrowSummary {
  activeEscrowBalance: number;
  activeEscrowCount: number;
  releasedEscrowTotal: number;
  releasedEscrowCount: number;
  refundedEscrowTotal: number;
  refundedEscrowCount: number;
  frozenEscrowTotal: number;
  frozenEscrowCount: number;
}

interface EscrowRow {
  id: string;
  amount: string;
  status: string;
  heldAt: string;
  order?: {
    id: string;
    orderNumber: string;
    vendorProfile?: { businessName: string };
    buyerProfile?: {
      user?: { firstName?: string; lastName?: string; phone?: string };
    };
  };
}

interface PayoutRow {
  id: string;
  type: string;
  amount: string;
  currency: string;
  status: string;
  method: string;
  destinationAccount: string;
  createdAt: string;
}

export default function AdminEscrowAndPayoutsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"escrow" | "payouts">("escrow");
  const [manualOrderRef, setManualOrderRef] = useState("");
  const [manualTxRef, setManualTxRef] = useState("");

  const {
    data: escrowData,
    isLoading: loadingEscrow,
    refetch: refetchEscrow,
  } = useQuery({
    queryKey: ["admin-escrow"],
    queryFn: async () => {
      const res = await api.get<{
        summary?: EscrowSummary;
        escrows?: EscrowRow[];
        data?: EscrowRow[];
      }>(API_ROUTES.payments.adminEscrow, { params: { page: 1, limit: 30 } });
      return res.data;
    },
  });

  const { data: payoutsData, isLoading: loadingPayouts } = useQuery({
    queryKey: ["admin-payouts"],
    queryFn: async () => {
      const res = await api.get<{ payouts?: PayoutRow[]; data?: PayoutRow[] }>(
        API_ROUTES.payments.adminPayouts,
        { params: { page: 1, limit: 30 } },
      );
      return res.data;
    },
  });

  const processPayoutMutation = useMutation({
    mutationFn: async (payoutId: string) => {
      const res = await api.post(API_ROUTES.payments.adminProcessPayout, {
        payoutId,
        gatewayRef: `DISBURSE-${Date.now()}`,
        notes: "Approved via Admin Escrow & Payouts panel",
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success("Payout processed");
      queryClient.invalidateQueries({ queryKey: ["admin-payouts"] });
    },
    onError: (err: Error) =>
      toast.error("Payout failed", { description: err.message }),
  });

  const refundMutation = useMutation({
    mutationFn: async (orderNumber: string) => {
      const res = await api.post(API_ROUTES.payments.adminRefund(orderNumber), {
        isFullRefund: true,
        reason: "Admin full refund from Escrow dashboard",
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success("Full escrow refund issued");
      queryClient.invalidateQueries({ queryKey: ["admin-escrow"] });
    },
    onError: (err: Error) =>
      toast.error("Refund failed", { description: err.message }),
  });

  const manualPaidMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(
        API_ROUTES.payments.adminManualOverride(manualOrderRef.trim()),
        {
          method: "MTN_MOBILE_MONEY",
          transactionReference: manualTxRef.trim() || `MANUAL-${Date.now()}`,
          notes: "Manual payment confirmation by Admin",
        },
      );
      return res.data;
    },
    onSuccess: () => {
      toast.success("Order manually marked as PAID and locked in Escrow");
      setManualOrderRef("");
      setManualTxRef("");
      queryClient.invalidateQueries({ queryKey: ["admin-escrow"] });
    },
    onError: (err: Error) =>
      toast.error("Override failed", { description: err.message }),
  });

  const handleExportCsv = async () => {
    try {
      const res = await api.get(API_ROUTES.payments.adminReconciliation, {
        params: { format: "csv" },
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `flexbay-reconciliation-${Date.now()}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error("CSV export failed", {
        description: err instanceof Error ? err.message : "Unable to export",
      });
    }
  };

  const summary = escrowData?.summary;
  const escrows = escrowData?.escrows || escrowData?.data || [];
  const payouts = payoutsData?.payouts || payoutsData?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">
            Escrow, Payouts & Reconciliation
          </h1>
          <p className="text-sm text-zinc-500">
            Monitor held buyer funds, issue refunds, confirm manual payments,
            and disburse payouts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetchEscrow()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-zinc-200 bg-white rounded-lg hover:bg-zinc-50"
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-zinc-900 text-white rounded-lg hover:bg-zinc-800"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <p className="text-xs font-medium text-zinc-500">
            Active Held Escrow
          </p>
          <p className="text-xl font-bold text-zinc-900 mt-1">
            {Number(summary?.activeEscrowBalance ?? 0).toLocaleString()} XAF
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            {summary?.activeEscrowCount ?? 0} active orders
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <p className="text-xs font-medium text-zinc-500">
            Released to Wallets
          </p>
          <p className="text-xl font-bold text-emerald-700 mt-1">
            {Number(summary?.releasedEscrowTotal ?? 0).toLocaleString()} XAF
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            {summary?.releasedEscrowCount ?? 0} orders cleared
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <p className="text-xs font-medium text-zinc-500">Frozen / Disputed</p>
          <p className="text-xl font-bold text-amber-600 mt-1">
            {Number(summary?.frozenEscrowTotal ?? 0).toLocaleString()} XAF
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            {summary?.frozenEscrowCount ?? 0} frozen escrows
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <p className="text-xs font-medium text-zinc-500">
            Refunded to Buyers
          </p>
          <p className="text-xl font-bold text-red-600 mt-1">
            {Number(summary?.refundedEscrowTotal ?? 0).toLocaleString()} XAF
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            {summary?.refundedEscrowCount ?? 0} refunds
          </p>
        </div>
      </div>

      {/* Manual Mark as Paid Override */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">
          Manual Payment Confirmation (Missed Webhook / Cash Desk)
        </h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={manualOrderRef}
            onChange={(e) => setManualOrderRef(e.target.value)}
            placeholder="Order Number or UUID (e.g. ORD-1794921...)"
            className="flex-1 px-3 py-2 text-sm border border-zinc-200 rounded-lg"
          />
          <input
            type="text"
            value={manualTxRef}
            onChange={(e) => setManualTxRef(e.target.value)}
            placeholder="Gateway / Cash Receipt Ref (optional)"
            className="flex-1 px-3 py-2 text-sm border border-zinc-200 rounded-lg"
          />
          <button
            type="button"
            disabled={!manualOrderRef.trim() || manualPaidMutation.isPending}
            onClick={() => manualPaidMutation.mutate()}
            className="px-4 py-2 text-xs font-bold bg-amber-500 text-white rounded-lg hover:bg-amber-600 disabled:opacity-50"
          >
            {manualPaidMutation.isPending ? "Saving..." : "Mark as Paid"}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-200">
        <button
          type="button"
          onClick={() => setTab("escrow")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            tab === "escrow"
              ? "border-amber-500 text-amber-700"
              : "border-transparent text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={15} /> Escrow Ledger ({escrows.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab("payouts")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            tab === "payouts"
              ? "border-amber-500 text-amber-700"
              : "border-transparent text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <Wallet size={15} /> Payout Queue ({payouts.length})
          </span>
        </button>
      </div>

      {tab === "escrow" ? (
        <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
          {loadingEscrow ? (
            <div className="p-8 text-center text-sm text-zinc-500">
              Loading escrow ledger...
            </div>
          ) : escrows.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">
              No escrow records yet.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {escrows.map((row) => (
                <div
                  key={row.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-zinc-900">
                      {row.order?.orderNumber ?? row.id.slice(0, 8)} ·{" "}
                      {Number(row.amount).toLocaleString()} XAF
                    </p>
                    <p className="text-xs text-zinc-500">
                      Vendor: {row.order?.vendorProfile?.businessName ?? "—"} ·
                      Status:{" "}
                      <span className="font-semibold">{row.status}</span>
                    </p>
                  </div>
                  {row.status === "HELD" && row.order?.orderNumber && (
                    <button
                      type="button"
                      onClick={() =>
                        refundMutation.mutate(row.order!.orderNumber)
                      }
                      disabled={refundMutation.isPending}
                      className="px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                    >
                      Issue Full Refund
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
          {loadingPayouts ? (
            <div className="p-8 text-center text-sm text-zinc-500">
              Loading payouts...
            </div>
          ) : payouts.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">
              No payout requests in queue.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {payouts.map((p) => (
                <div
                  key={p.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-zinc-900">
                      {p.type.toUpperCase()} ·{" "}
                      {Number(p.amount).toLocaleString()} {p.currency}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {p.method} → {p.destinationAccount} · Status:{" "}
                      <span className="font-semibold">{p.status}</span>
                    </p>
                  </div>
                  {p.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => processPayoutMutation.mutate(p.id)}
                      disabled={processPayoutMutation.isPending}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                    >
                      <CheckCircle2 size={13} /> Disburse Payout
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
