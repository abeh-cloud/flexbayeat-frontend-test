// src/features/Admin/services/fetchEngine.ts
import { api } from "@/lib/api";
import { API_ROUTES } from "@/lib/endpoints";
import {
  AdminAvailableRider,
  AdminOrderDetailResponse,
  AdminOrdersListResponse,
  AdminOrdersQueryParams,
  AdminProfile,
  AdminProfilePayload,
  AdminRiderDocumentsResponse,
  AdminRidersListResponse,
  AdminVendorDocumentsResponse,
  AdminVendorsListResponse,
  ApproveRiderPayload,
  ApproveVendorPayload,
  AssignedOrdersResponse,
  AutoAssignPayload,
  ManualAssignPayload,
  UnassignedOrdersResponse,
  PendingRider,
  PendingVendor,
  VerifyVendorDocumentResponse,
} from "../types";

export const adminFetchEngine = {
  getProfile: async (): Promise<AdminProfile> => {
    const response = await api.get<AdminProfile>(API_ROUTES.admin.profile);
    return response.data;
  },

  createProfile: async (payload: AdminProfilePayload): Promise<AdminProfile> => {
    const response = await api.post<AdminProfile>(API_ROUTES.admin.profile, payload);
    return response.data;
  },

  updateProfile: async (payload: AdminProfilePayload): Promise<AdminProfile> => {
    const response = await api.patch<AdminProfile>(API_ROUTES.admin.profile, payload);
    return response.data;
  },

  getPendingVendors: async (): Promise<PendingVendor[]> => {
    const response = await api.get<PendingVendor[]>(API_ROUTES.admin.pendingVendors);
    return response.data;
  },

  approveVendor: async (id: string, payload: ApproveVendorPayload): Promise<void> => {
    const response = await api.post(API_ROUTES.admin.approveVendor(id), payload);
    return response.data;
  },

  getPendingRiders: async (): Promise<PendingRider[]> => {
    const response = await api.get<PendingRider[]>(API_ROUTES.admin.pendingRiders);
    return response.data;
  },

  approveRider: async (id: string, payload: ApproveRiderPayload): Promise<void> => {
    const response = await api.post(API_ROUTES.admin.approveRider(id), payload);
    return response.data;
  },

  // ── Vendor & Rider Full Directory + Document Review ────────────────────────

  getVendors: async (params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminVendorsListResponse> => {
    const cleanParams: Record<string, unknown> = {};
    if (params?.status) cleanParams.status = params.status;
    if (params?.search) cleanParams.search = params.search;
    if (params?.page) cleanParams.page = params.page;
    if (params?.limit) cleanParams.limit = params.limit;
    const response = await api.get<AdminVendorsListResponse>(
      API_ROUTES.admin.vendors,
      { params: cleanParams },
    );
    return response.data;
  },

  getVendorDocuments: async (
    vendorId: string,
  ): Promise<AdminVendorDocumentsResponse> => {
    const response = await api.get<AdminVendorDocumentsResponse>(
      API_ROUTES.admin.vendorDocuments(vendorId),
    );
    return response.data;
  },

  verifyVendorDocument: async (
    vendorId: string,
    documentId: string,
  ): Promise<VerifyVendorDocumentResponse> => {
    const response = await api.patch<VerifyVendorDocumentResponse>(
      API_ROUTES.admin.verifyVendorDocument(vendorId, documentId),
    );
    return response.data;
  },

  getRiders: async (params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminRidersListResponse> => {
    const cleanParams: Record<string, unknown> = {};
    if (params?.status) cleanParams.status = params.status;
    if (params?.search) cleanParams.search = params.search;
    if (params?.page) cleanParams.page = params.page;
    if (params?.limit) cleanParams.limit = params.limit;
    const response = await api.get<AdminRidersListResponse>(
      API_ROUTES.admin.riders,
      { params: cleanParams },
    );
    return response.data;
  },

  getRiderDocuments: async (
    riderId: string,
  ): Promise<AdminRiderDocumentsResponse> => {
    const response = await api.get<AdminRiderDocumentsResponse>(
      API_ROUTES.admin.riderDocuments(riderId),
    );
    return response.data;
  },

  // ── Full Order Oversight ───────────────────────────────────────────────────

  getOrders: async (
    params?: AdminOrdersQueryParams,
  ): Promise<AdminOrdersListResponse> => {
    const cleanParams: Record<string, unknown> = {};
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null && v !== "") {
          cleanParams[k] = v;
        }
      }
    }
    const response = await api.get<AdminOrdersListResponse>(
      API_ROUTES.admin.orders,
      { params: cleanParams },
    );
    return response.data;
  },

  getOrderById: async (
    idOrNumber: string,
  ): Promise<AdminOrderDetailResponse> => {
    const response = await api.get<AdminOrderDetailResponse>(
      API_ROUTES.admin.orderById(idOrNumber),
    );
    return response.data;
  },

  // ── Delivery / Rider assignment management ─────────────────────────────────

  getUnassignedOrders: async (
    page = 1,
    limit = 20,
  ): Promise<UnassignedOrdersResponse> => {
    const response = await api.get<UnassignedOrdersResponse>(
      API_ROUTES.admin.unassignedOrders,
      { params: { page, limit } },
    );
    return response.data;
  },

  getAssignedOrders: async (
    page = 1,
    limit = 20,
    status?: string,
    riderId?: string,
  ): Promise<AssignedOrdersResponse> => {
    const params: Record<string, unknown> = { page, limit };
    if (status) params.status = status;
    if (riderId) params.riderId = riderId;
    const response = await api.get<AssignedOrdersResponse>(
      API_ROUTES.admin.assignedOrders,
      { params },
    );
    return response.data;
  },

  manualAssign: async (
    id: string,
    payload: ManualAssignPayload,
  ): Promise<void> => {
    const response = await api.post(API_ROUTES.admin.manualAssign(id), payload);
    return response.data;
  },

  autoAssign: async (
    id: string,
    payload: AutoAssignPayload,
  ): Promise<void> => {
    const response = await api.post(API_ROUTES.admin.autoAssign(id), payload);
    return response.data;
  },

  getAvailableRiders: async (
    latitude: number,
    longitude: number,
    radiusKm: number,
  ): Promise<AdminAvailableRider[]> => {
    const response = await api.get<{ riders: AdminAvailableRider[] }>(
      API_ROUTES.admin.availableRiders,
      { params: { latitude, longitude, radiusKm } },
    );
    return response.data.riders ?? [];
  },
};
