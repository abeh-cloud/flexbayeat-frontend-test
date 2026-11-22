// src/features/Payment/hooks/usePaymentStatusQuery.ts
'use client';
import { useQuery } from '@tanstack/react-query';
import { paymentFetchEngine } from '../services/paymentFetchEngine';
import { PaymentStatusResponse } from '../types/payment.types';

export function usePaymentStatusQuery(orderId: string | null | undefined, enabled = true) {
  const query = useQuery<PaymentStatusResponse>({
    queryKey: ['paymentStatus', orderId],
    queryFn: () => {
      if (!orderId) throw new Error('Order ID is required to poll status');
      return paymentFetchEngine.checkPaymentStatus(orderId);
    },
    enabled: !!orderId && enabled,
    refetchInterval: (q) => {
      const data = q.state.data;
      if (!data) return 3000;
      // Stop polling if payment verified or reached terminal state
      if (data.verified || data.paymentStatus === 'SUCCESS' || data.paymentStatus === 'FAILED' || data.paymentStatus === 'CANCELLED') {
        return false;
      }
      return 3000;
    },
    refetchIntervalInBackground: true,
    staleTime: 1000,
  });

  const isSuccess = query.data?.verified === true || query.data?.paymentStatus === 'SUCCESS';
  const isFailed = query.data?.paymentStatus === 'FAILED';
  const isPending = !isSuccess && !isFailed;

  return {
    ...query,
    paymentStatus: query.data?.paymentStatus,
    verified: query.data?.verified ?? false,
    isSuccess,
    isFailed,
    isPending,
  };
}
