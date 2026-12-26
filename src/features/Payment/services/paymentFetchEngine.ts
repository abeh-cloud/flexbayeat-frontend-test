// src/features/Payment/services/paymentFetchEngine.ts
import { api } from '@/lib/api';
import { API_ROUTES } from '@/lib/endpoints';
import {
  InitiatePaymentPayload,
  InitiatePaymentResponse,
  PaymentStatusResponse,
  RetryPaymentPayload,
  OrderPaymentRecord,
  EscrowListResponse,
  AdminRefundPayload,
  ManualOverridePayload,
  PayoutListResponse,
  ProcessPayoutPayload,
  ReconciliationResponse,
  AdminPlatformRevenueResponse,
  PaymentMethod,
  EscrowStatus,
} from '../types/payment.types';

const dev = process.env.NODE_ENV === 'development';

export const paymentFetchEngine = {
  // ── Buyer / Checkout Operations ───────────────────────────────────────────

  initiatePayment: async (payload: InitiatePaymentPayload): Promise<InitiatePaymentResponse> => {
    const res = await api.post<InitiatePaymentResponse>(API_ROUTES.payments.initiate, payload);
    if (dev) console.log('[Payment] Initiate response:', res.data);
    return res.data;
  },

  initiateMomoQuickPush: async (payload: {
    orderId: string;
    phone: string;
    paymentMethod: PaymentMethod;
    locale?: 'en' | 'fr';
  }): Promise<InitiatePaymentResponse> => {
    const res = await api.post<InitiatePaymentResponse>(API_ROUTES.payments.initiateMomo, payload);
    if (dev) console.log('[Payment] Quick Push response:', res.data);
    return res.data;
  },

  checkPaymentStatus: async (orderId: string): Promise<PaymentStatusResponse> => {
    const res = await api.get<PaymentStatusResponse>(API_ROUTES.payments.status(orderId));
    return res.data;
  },

  verifyPayment: async (orderId: string): Promise<PaymentStatusResponse> => {
    const res = await api.post<PaymentStatusResponse>(API_ROUTES.payments.verify(orderId));
    return res.data;
  },

  retryPayment: async (orderId: string, payload?: RetryPaymentPayload): Promise<InitiatePaymentResponse> => {
    const res = await api.post<InitiatePaymentResponse>(API_ROUTES.payments.retry(orderId), payload || {});
    return res.data;
  },

  cancelOrder: async (
    orderId: string,
    reason?: string
  ): Promise<{ success: boolean; message: string; refundAmount?: number }> => {
    const res = await api.post(API_ROUTES.payments.cancel(orderId), {
      reason: reason || 'Customer cancelled within grace period',
    });
    return res.data;
  },

  confirmDelivery: async (
    orderId: string,
    notes?: string
  ): Promise<{ success: boolean; message: string; escrowStatus: EscrowStatus }> => {
    const res = await api.post(API_ROUTES.payments.confirmDelivery(orderId), {
      notes: notes || 'Delivery confirmed by customer',
    });
    return res.data;
  },

  getOrderPaymentDetails: async (orderId: string): Promise<OrderPaymentRecord> => {
    const res = await api.get<OrderPaymentRecord>(API_ROUTES.payments.orderDetails(orderId));
    return res.data;
  },

  // ── Admin / Finance Operations ────────────────────────────────────────────

  getAdminEscrow: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<EscrowListResponse> => {
    const res = await api.get<EscrowListResponse>(API_ROUTES.payments.adminEscrow, {
      params,
    });
    return res.data;
  },

  getAllPayments: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<{ payments: OrderPaymentRecord[]; total: number }> => {
    const res = await api.get(API_ROUTES.payments.adminAllPayments, {
      params,
    });
    return res.data;
  },

  adminRefund: async (
    orderId: string,
    payload: AdminRefundPayload
  ): Promise<{ success: boolean; message: string }> => {
    const res = await api.post(API_ROUTES.payments.adminRefund(orderId), payload);
    return res.data;
  },

  adminManualOverride: async (
    orderId: string,
    payload: ManualOverridePayload
  ): Promise<{ success: boolean; message: string }> => {
    const res = await api.post(API_ROUTES.payments.adminManualOverride(orderId), payload);
    return res.data;
  },

  getAdminPayouts: async (params?: {
    type?: 'vendor' | 'rider';
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PayoutListResponse> => {
    const res = await api.get<PayoutListResponse>(API_ROUTES.payments.adminPayouts, {
      params,
    });
    return res.data;
  },

  processPayout: async (payload: ProcessPayoutPayload): Promise<{ success: boolean; message: string }> => {
    const res = await api.post(API_ROUTES.payments.adminProcessPayout, payload);
    return res.data;
  },

  getReconciliationReport: async (params?: {
    startDate?: string;
    endDate?: string;
  }): Promise<ReconciliationResponse> => {
    const res = await api.get<ReconciliationResponse>(API_ROUTES.payments.adminReconciliation, {
      params: { ...params, format: 'json' },
    });
    return res.data;
  },

  getAdminPlatformRevenue: async (params?: {
    startDate?: string;
    endDate?: string;
  }): Promise<AdminPlatformRevenueResponse> => {
    const res = await api.get<AdminPlatformRevenueResponse>(
      API_ROUTES.payments.adminPlatformRevenue,
      { params },
    );
    return res.data;
  },

  downloadReconciliationCsv: async (params?: {
    startDate?: string;
    endDate?: string;
  }): Promise<Blob> => {
    const res = await api.get(API_ROUTES.payments.adminReconciliation, {
      params: { ...params, format: 'csv' },
      responseType: 'blob',
    });
    return res.data;
  },

  resolveFailedPayment: async (
    paymentId: string,
    payload: { action: 'retry' | 'mark_resolved' | 'cancel'; note?: string }
  ): Promise<{ success: boolean; message: string }> => {
    const res = await api.post(API_ROUTES.payments.adminResolvePayment(paymentId), payload);
    return res.data;
  },
};
