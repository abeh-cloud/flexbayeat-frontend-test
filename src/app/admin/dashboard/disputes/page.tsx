"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { API_ROUTES } from "@/lib/endpoints";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";

interface DisputeItem {
  id: string;
  ticketNumber: string;
  issueType: string;
  status: string;
  description: string;
  slaDeadline?: string;
  slaInfo?: {
    isBreached: boolean;
    slaStatus: string;
  };
  order?: {
    orderNumber: string;
    total: string;
  };
}

export default function AdminDisputesPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolutionMode, setResolutionMode] = useState<
    "FULL_REFUND" | "PARTIAL_REFUND" | "NO_REFUND"
  >("FULL_REFUND");
  const [partialAmount, setPartialAmount] = useState("");
  const [resolutionNote, setResolutionNote] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-disputes", statusFilter],
    queryFn: async () => {
      const res = await api.get<{
        data?: DisputeItem[];
        stats?: {
          total: number;
          open: number;
          underReview: number;
          resolved: number;
          slaBreached: number;
        };
      }>(API_ROUTES.disputes.base, {
        params: statusFilter
          ? { status: statusFilter, page: 1, limit: 30 }
          : { page: 1, limit: 30 },
      });
      return res.data;
    },
  });

  const resolveMutation = useMutation({
    mutationFn: async (disputeId: string) => {
      const payload: Record<string, unknown> = {
        resolution: resolutionMode,
        resolutionNote:
          resolutionNote.trim() ||
          `Resolved via Admin panel (${resolutionMode})`,
      };
      if (resolutionMode === "PARTIAL_REFUND") {
        payload.refundAmount = Number(partialAmount);
      }
      const res = await api.post(
        API_ROUTES.disputes.resolve(disputeId),
        payload,
      );
      return res.data;
    },
    onSuccess: () => {
      toast.success("Dispute resolved and escrow updated");
      setResolvingId(null);
      setPartialAmount("");
      setResolutionNote("");
      queryClient.invalidateQueries({ queryKey: ["admin-disputes"] });
      queryClient.invalidateQueries({ queryKey: ["admin-escrow"] });
    },
    onError: (err: Error) =>
      toast.error("Resolution failed", { description: err.message }),
  });

  const disputes = data?.data || [];
  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">
            Disputes & 48h SLA Resolution
          </h1>
          <p className="text-sm text-zinc-500">
            Review buyer dispute evidence, monitor SLA deadlines, and release or
            refund frozen escrow.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs font-semibold border border-zinc-200 rounded-lg bg-white"
        >
          <option value="">All Statuses</option>
          <option value="OPEN">OPEN</option>
          <option value="UNDER_REVIEW">UNDER_REVIEW</option>
          <option value="RESOLVED">RESOLVED</option>
          <option value="CLOSED">CLOSED</option>
        </select>
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-white border border-zinc-200 rounded-xl p-3.5">
            <p className="text-[11px] text-zinc-500">Total</p>
            <p className="text-lg font-bold text-zinc-900">{stats.total}</p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-3.5">
            <p className="text-[11px] text-zinc-500">Open</p>
            <p className="text-lg font-bold text-amber-600">{stats.open}</p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-3.5">
            <p className="text-[11px] text-zinc-500">Under Review</p>
            <p className="text-lg font-bold text-blue-600">
              {stats.underReview}
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-3.5">
            <p className="text-[11px] text-zinc-500">Resolved</p>
            <p className="text-lg font-bold text-emerald-600">
              {stats.resolved}
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-3.5">
            <p className="text-[11px] text-zinc-500">SLA Breached</p>
            <p className="text-lg font-bold text-red-600">
              {stats.slaBreached}
            </p>
          </div>
        </div>
      )}

      <div className="bg-white border border-zinc-200 rounded-xl divide-y divide-zinc-100">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-zinc-500">
            Loading disputes...
          </div>
        ) : disputes.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-500">
            No disputes match the current filter.
          </div>
        ) : (
          disputes.map((d) => {
            const isClosed = d.status === "RESOLVED" || d.status === "CLOSED";
            return (
              <div key={d.id} className="p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-zinc-900">
                        #{d.ticketNumber}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                        {d.issueType}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">
                        {d.status}
                      </span>
                      {d.slaInfo?.isBreached && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-red-100 text-red-700">
                          <AlertTriangle size={11} /> SLA Breached
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 mt-1">
                      Order: {d.order?.orderNumber ?? "—"} · Total:{" "}
                      {Number(d.order?.total ?? 0).toLocaleString()} XAF
                    </p>
                    <p className="text-sm text-zinc-700 mt-2">
                      {d.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {d.slaDeadline && !isClosed && (
                      <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                        <Clock size={13} /> SLA:{" "}
                        {new Date(d.slaDeadline).toLocaleDateString()}
                      </span>
                    )}
                    {!isClosed && (
                      <button
                        type="button"
                        onClick={() =>
                          setResolvingId(resolvingId === d.id ? null : d.id)
                        }
                        className="px-3 py-1.5 text-xs font-semibold bg-zinc-900 text-white rounded-lg hover:bg-zinc-800"
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                </div>

                {resolvingId === d.id && (
                  <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-lg space-y-3">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-600 mb-1">
                          Resolution Decision
                        </label>
                        <select
                          value={resolutionMode}
                          onChange={(e) =>
                            setResolutionMode(
                              e.target.value as
                                | "FULL_REFUND"
                                | "PARTIAL_REFUND"
                                | "NO_REFUND",
                            )
                          }
                          className="w-full px-3 py-2 text-xs border border-zinc-200 rounded-lg bg-white"
                        >
                          <option value="FULL_REFUND">
                            Full Refund (100% to Buyer)
                          </option>
                          <option value="PARTIAL_REFUND">
                            Partial Refund (Split Escrow)
                          </option>
                          <option value="NO_REFUND">
                            No Refund (Release Escrow to Vendor)
                          </option>
                        </select>
                      </div>
                      {resolutionMode === "PARTIAL_REFUND" && (
                        <div>
                          <label className="block text-xs font-semibold text-zinc-600 mb-1">
                            Refund Amount (XAF)
                          </label>
                          <input
                            type="number"
                            value={partialAmount}
                            onChange={(e) => setPartialAmount(e.target.value)}
                            placeholder="e.g. 1500"
                            className="w-full px-3 py-2 text-xs border border-zinc-200 rounded-lg bg-white"
                          />
                        </div>
                      )}
                    </div>
                    <input
                      type="text"
                      value={resolutionNote}
                      onChange={(e) => setResolutionNote(e.target.value)}
                      placeholder="Resolution rationale / note sent to buyer & vendor"
                      className="w-full px-3 py-2 text-xs border border-zinc-200 rounded-lg bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => resolveMutation.mutate(d.id)}
                      disabled={
                        resolveMutation.isPending ||
                        (resolutionMode === "PARTIAL_REFUND" &&
                          !Number(partialAmount))
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 size={14} />
                      {resolveMutation.isPending
                        ? "Resolving..."
                        : "Confirm Resolution"}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
