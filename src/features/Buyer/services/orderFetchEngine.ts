// src/features/Buyer/services/orderFetchEngine.ts
import { api } from '@/lib/api';
import { API_ROUTES } from '@/lib/endpoints';
import {
  Order,
  CheckoutPayload,
  ReviewPayload,
  InitiatePaymentPayload,
  InitiatePaymentResponse,
  PaymentStatusResponse,
  CreateDisputePayload,
} from '../types/order.types';
import { Cart } from '../types/cart.types';

const dev = process.env.NODE_ENV === 'development';

export const orderFetchEngine = {
  getOrders: async (): Promise<Order[]> => {
    const res = await api.get<Order[]>(API_ROUTES.buyer.orders);
    return Array.isArray(res.data) ? res.data : [];
  },

  getOrder: async (orderId: string): Promise<Order | null> => {
    try {
      const res = await api.get<Order>(API_ROUTES.buyer.order(orderId));
      return res.data ?? null;
    } catch {
      try {
        const orders = await orderFetchEngine.getOrders();
        const found = orders.find(
          (o) =>
            o.id === orderId ||
            o.orderNumber?.toLowerCase() === orderId.toLowerCase()
        );
        return found ?? null;
      } catch (err) {
        if (dev) console.error('[getOrder] fallback error:', err);
        return null;
      }
    }
  },

  checkout: async (payload: CheckoutPayload): Promise<Order> => {
    const res = await api.post<Order>(API_ROUTES.buyer.checkout, payload);
    if (dev) console.log('[Checkout] response:', res.data);
    return res.data;
  },

  initiatePayment: async (
    payload: InitiatePaymentPayload,
  ): Promise<InitiatePaymentResponse> => {
    const res = await api.post<InitiatePaymentResponse>(
      API_ROUTES.payments.initiate,
      payload,
    );
    return res.data;
  },

  checkPaymentStatus: async (
    orderIdOrNumber: string,
  ): Promise<PaymentStatusResponse> => {
    const res = await api.get<PaymentStatusResponse>(
      API_ROUTES.payments.status(orderIdOrNumber),
    );
    return res.data;
  },

  retryPayment: async (
    orderId: string,
    phone?: string,
  ): Promise<InitiatePaymentResponse> => {
    const res = await api.post<InitiatePaymentResponse>(
      API_ROUTES.payments.retry(orderId),
      phone ? { phone } : {},
    );
    return res.data;
  },

  cancelOrder: async (
    orderId: string,
    reason: string,
  ): Promise<{ success: boolean; message: string }> => {
    const res = await api.post<{ success: boolean; message: string }>(
      API_ROUTES.payments.cancel(orderId),
      { reason },
    );
    return res.data;
  },

  confirmDelivery: async (
    orderId: string,
    notes?: string,
  ): Promise<{ success: boolean; message?: string }> => {
    const res = await api.post<{ success: boolean; message?: string }>(
      API_ROUTES.payments.confirmDelivery(orderId),
      notes ? { notes } : {},
    );
    return res.data;
  },

  openDispute: async (payload: CreateDisputePayload): Promise<unknown> => {
    const formData = new FormData();
    formData.append('orderId', payload.orderId);
    formData.append('issueType', payload.issueType);
    formData.append('description', payload.description);
    if (payload.files && payload.files.length > 0) {
      payload.files.forEach((file) => formData.append('files', file));
    }
    const res = await api.post(API_ROUTES.disputes.base, formData);
    return res.data;
  },

  reorder: async (orderId: string): Promise<Cart> => {
    const res = await api.post<Cart>(API_ROUTES.buyer.reorder(orderId));
    return res.data;
  },

  review: async (orderId: string, payload: ReviewPayload): Promise<void> => {
    await api.post(API_ROUTES.buyer.review(orderId), payload);
  },
};