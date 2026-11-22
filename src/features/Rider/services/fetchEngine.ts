// src/features/Rider/services/fetchEngine.ts
import { api } from "@/lib/api";
import { API_ROUTES } from "@/lib/endpoints";
const dev = process.env.NODE_ENV === "development";
import type {
  RiderProfile,
  RiderProfilePayload,
  UpdateRiderProfilePayload,
  RiderLocationPayload,
  RiderCurrentLocation,
  DeliveryTask,
  AcceptDeliveryDto,
  DeclineDeliveryDto,
  ConfirmPickupDto,
  ConfirmDeliveryDto,
  UpdateDeliveryStatusDto,
  DeliveryActionResponse,
  EarningsSummary,
  EarningsEntry,
  Payout,
  RequestPayoutPayload,
  ReportIssuePayload,
  HeatmapCell,
} from "../types";

// ── Multipart helper ────────────────────────────────────────────────────────
/** Wraps payload in FormData when it contains a File, otherwise returns as-is. */
function toFormData<T extends object>(payload: T): T | FormData {
  const hasFile = Object.values(payload).some((v) => v instanceof File);
  if (!hasFile) return payload;
  const fd = new FormData();
  for (const [key, val] of Object.entries(payload)) {
    if (val != null) fd.append(key, val instanceof File ? val : String(val));
  }
  return fd as unknown as T;
}

export const riderFetchEngine = {
  // ── Profile ───────────────────────────────────────────────────────────────
  getProfile: async (): Promise<RiderProfile> => {
    const res = await api.get<RiderProfile>(API_ROUTES.rider.profile);
    return res.data;
  },

  createProfile: async (
    payload: RiderProfilePayload,
  ): Promise<RiderProfile> => {
    const res = await api.post<RiderProfile>(
      API_ROUTES.rider.profile,
      toFormData(payload),
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return res.data;
  },

  updateProfile: async (
    payload: UpdateRiderProfilePayload,
  ): Promise<RiderProfile> => {
    const res = await api.patch<RiderProfile>(
      API_ROUTES.rider.profile,
      payload,
    );
    return res.data;
  },

  // ── Location ───────────────────────────────────────────────────────────────
  updateLocation: async (payload: RiderLocationPayload): Promise<void> => {
    await api.patch(API_ROUTES.rider.location, payload);
  },

  getLocation: async (): Promise<RiderCurrentLocation | null> => {
    const res = await api.get(API_ROUTES.rider.getLocation);
    return res.data ?? null;
  },

  // ── Deliveries ────────────────────────────────────────────────────────────
  getAvailableDeliveries: async (): Promise<DeliveryTask[]> => {
    const res = await api.get(API_ROUTES.rider.availableDeliveries);
    return Array.isArray(res.data) ? res.data : [];
  },

  getAssignedDeliveries: async (): Promise<DeliveryTask[]> => {
    const res = await api.get(API_ROUTES.rider.assignedDeliveries);
    return Array.isArray(res.data) ? res.data : [];
  },

  acceptDelivery: async (
    payload: AcceptDeliveryDto,
  ): Promise<DeliveryActionResponse> => {
    const res = await api.post(API_ROUTES.rider.acceptDelivery, payload);
    return res.data;
  },

  declineDelivery: async (
    id: string,
    payload: DeclineDeliveryDto,
  ): Promise<DeliveryActionResponse> => {
    const res = await api.post(API_ROUTES.rider.declineDelivery(id), payload);
    return res.data;
  },

  updateDeliveryStatus: async (
    id: string,
    payload: UpdateDeliveryStatusDto,
  ): Promise<DeliveryActionResponse> => {
    const res = await api.patch(
      API_ROUTES.rider.updateDeliveryStatus(id),
      payload,
    );
    return res.data;
  },

  // ── Confirm Pickup ─────────────────────────────────────────────────
  confirmPickup: async (
    id: string,
    payload: ConfirmPickupDto,
  ): Promise<DeliveryActionResponse> => {
    const res = await api.post(
      API_ROUTES.rider.confirmPickup(id),
      toFormData(payload),
    );
    return res.data;
  },

  // ── Confirm Delivery ───────────────────────────────────────────────
  confirmDelivery: async (
    id: string,
    payload: ConfirmDeliveryDto,
  ): Promise<DeliveryActionResponse> => {
    const res = await api.post(
      API_ROUTES.rider.confirmDelivery(id),
      toFormData(payload),
    );
    return res.data;
  },

  // ── Earnings ────────────────────────────────────────────────────────────────
  getEarningsHistory: async (): Promise<EarningsEntry[]> => {
    const res = await api.get(API_ROUTES.rider.earningsHistory);
    // API returns { earnings: [], total, page, limit, totalPages, summary }
    const data = res.data as { earnings?: EarningsEntry[] };
    return Array.isArray(data?.earnings) ? data.earnings : [];
  },

  getEarningsSummary: async (): Promise<EarningsSummary | null> => {
    const res = await api.get(API_ROUTES.rider.earningsSummary);
    // API returns { summary: { totalEarnings, availableBalance, ... } }
    const data = res.data as { summary?: EarningsSummary };
    return data?.summary ?? null;
  },

  // ── Payouts ─────────────────────────────────────────────────────────────────
  getPayouts: async (): Promise<Payout[]> => {
    const res = await api.get(API_ROUTES.rider.payouts);
    return Array.isArray(res.data) ? res.data : [];
  },

  requestPayout: async (payload: RequestPayoutPayload): Promise<Payout> => {
    const res = await api.post(API_ROUTES.rider.requestPayout, payload);
    return res.data;
  },

  // ── Issues ──────────────────────────────────────────────────────────────────
  reportIssue: async (
    id: string,
    payload: ReportIssuePayload,
  ): Promise<{ success: boolean }> => {
    const res = await api.post(API_ROUTES.rider.reportIssue(id), payload);
    return res.data;
  },

  // ── Demand Heatmap ────────────────────────────────────────────────────────
  getDemandHeatmap: async (params: {
    latitude: number;
    longitude: number;
    radiusKm?: number;
    gridResolution?: number;
  }): Promise<HeatmapCell[]> => {
    const res = await api.get<HeatmapCell[]>(API_ROUTES.rider.demandHeatmap, {
      params,
    });
    if (dev)
      console.log(
        "[DemandHeatmap] raw response:",
        JSON.stringify(res.data, null, 2),
      );
    if (!res.data) return [];
    const raw = Array.isArray(res.data) ? res.data : [res.data];
    // Normalise: API returns latitude/longitude, orderCount, level, radiusMeters
    return raw
      .map((c: any) => ({
        lat: Number(c.latitude ?? c.lat ?? 0),
        lng: Number(c.longitude ?? c.lng ?? 0),
        count: Number(c.orderCount ?? c.count ?? 0),
        demandLevel: Number(c.level ?? c.demandLevel ?? 1) as 1 | 2 | 3 | 4,
      }))
      .filter((c) => isFinite(c.lat) && isFinite(c.lng));
  },
};
