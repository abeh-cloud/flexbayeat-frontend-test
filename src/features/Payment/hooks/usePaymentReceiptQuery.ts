// src/features/Payment/hooks/usePaymentReceiptQuery.ts
'use client';
import { useQuery } from '@tanstack/react-query';
import { paymentFetchEngine } from '../services/paymentFetchEngine';
import { OrderPaymentRecord } from '../types/payment.types';

export function usePaymentReceiptQuery(orderId: string | null | undefined, enabled = true) {
  return useQuery<OrderPaymentRecord | null>({
    queryKey: ['paymentDetails', orderId],
    queryFn: async () => {
      if (!orderId) return null;
      try {
        return await paymentFetchEngine.getOrderPaymentDetails(orderId);
      } catch {
        return null;
      }
    },
    enabled: !!orderId && enabled,
    staleTime: 1000 * 30, // 30 seconds
  });
}
