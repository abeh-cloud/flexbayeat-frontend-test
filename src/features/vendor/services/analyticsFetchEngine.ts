// src/features/vendor/services/analyticsFetchEngine.ts
import { api } from '@/lib/api';
import { API_ROUTES } from '@/lib/endpoints';
import type {
  VendorAnalytics,
  VendorWalletSummary,
  VendorPayout,
  VendorPayoutHistoryResponse,
  RequestVendorPayoutPayload,
} from '../types/analytics.types';

export const analyticsFetchEngine = {
  getAnalytics: async (): Promise<VendorAnalytics> => {
    const res = await api.get<VendorAnalytics>(API_ROUTES.vendor.analytics);
    return res.data;
  },

  getWallet: async (): Promise<VendorWalletSummary> => {
    const res = await api.get<VendorWalletSummary>(API_ROUTES.vendor.wallet);
    return res.data;
  },

  getPayouts: async (page = 1, limit = 20): Promise<VendorPayoutHistoryResponse> => {
    const res = await api.get<VendorPayoutHistoryResponse | VendorPayout[]>(
      API_ROUTES.vendor.payouts,
      { params: { page, limit } },
    );
    if (Array.isArray(res.data)) {
      return {
        payouts: res.data,
        total: res.data.length,
        page,
        limit,
        totalPages: 1,
      };
    }
    return {
      payouts: Array.isArray(res.data?.payouts) ? res.data.payouts : [],
      total: res.data?.total ?? 0,
      page: res.data?.page ?? page,
      limit: res.data?.limit ?? limit,
      totalPages: res.data?.totalPages ?? 0,
    };
  },

  requestPayout: async (payload: RequestVendorPayoutPayload): Promise<VendorPayout> => {
    const res = await api.post<VendorPayout>(API_ROUTES.vendor.requestPayout, payload);
    return res.data;
  },
};
