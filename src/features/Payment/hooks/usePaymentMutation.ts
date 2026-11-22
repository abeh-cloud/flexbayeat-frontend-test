// src/features/Payment/hooks/usePaymentMutation.ts
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { paymentFetchEngine } from '../services/paymentFetchEngine';
import {
  InitiatePaymentPayload,
  RetryPaymentPayload,
  AdminRefundPayload,
  ManualOverridePayload,
  ProcessPayoutPayload,
} from '../types/payment.types';

const dev = process.env.NODE_ENV === 'development';

export function usePaymentMutation() {
  const queryClient = useQueryClient();

  const initiateMutation = useMutation({
    mutationFn: (payload: InitiatePaymentPayload) => paymentFetchEngine.initiatePayment(payload),
    onError: (error: Error) => {
      if (dev) console.error('[initiatePayment]', error);
    },
  });

  const retryMutation = useMutation({
    mutationFn: ({ orderId, payload }: { orderId: string; payload?: RetryPaymentPayload }) =>
      paymentFetchEngine.retryPayment(orderId, payload),
    onError: (error: Error) => {
      if (dev) console.error('[retryPayment]', error);
      toast.error('Payment retry failed', { description: error.message, duration: 5000 });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason?: string }) =>
      paymentFetchEngine.cancelOrder(orderId, reason),
    onSuccess: (data, variables) => {
      toast.success(data.message || 'Order cancelled & refund issued', { duration: 4000 });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', variables.orderId] });
      queryClient.invalidateQueries({ queryKey: ['paymentDetails', variables.orderId] });
    },
    onError: (error: Error) => {
      if (dev) console.error('[cancelOrder]', error);
      toast.error('Order cancellation failed', { description: error.message, duration: 5000 });
    },
  });

  const confirmDeliveryMutation = useMutation({
    mutationFn: ({ orderId, notes }: { orderId: string; notes?: string }) =>
      paymentFetchEngine.confirmDelivery(orderId, notes),
    onSuccess: (data, variables) => {
      toast.success(data.message || 'Delivery confirmed. Escrow released!', { duration: 4000 });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', variables.orderId] });
      queryClient.invalidateQueries({ queryKey: ['paymentDetails', variables.orderId] });
    },
    onError: (error: Error) => {
      if (dev) console.error('[confirmDelivery]', error);
      toast.error('Confirmation failed', { description: error.message, duration: 5000 });
    },
  });

  const adminRefundMutation = useMutation({
    mutationFn: ({ orderId, payload }: { orderId: string; payload: AdminRefundPayload }) =>
      paymentFetchEngine.adminRefund(orderId, payload),
    onSuccess: (data, variables) => {
      toast.success(data.message || 'Refund successfully processed', { duration: 4000 });
      queryClient.invalidateQueries({ queryKey: ['adminEscrow'] });
      queryClient.invalidateQueries({ queryKey: ['adminAllPayments'] });
      queryClient.invalidateQueries({ queryKey: ['paymentDetails', variables.orderId] });
    },
    onError: (error: Error) => {
      if (dev) console.error('[adminRefund]', error);
      toast.error('Refund failed', { description: error.message, duration: 5000 });
    },
  });

  const manualOverrideMutation = useMutation({
    mutationFn: ({ orderId, payload }: { orderId: string; payload: ManualOverridePayload }) =>
      paymentFetchEngine.adminManualOverride(orderId, payload),
    onSuccess: (data, variables) => {
      toast.success(data.message || 'Manual payment recorded', { duration: 4000 });
      queryClient.invalidateQueries({ queryKey: ['adminEscrow'] });
      queryClient.invalidateQueries({ queryKey: ['adminAllPayments'] });
      queryClient.invalidateQueries({ queryKey: ['paymentDetails', variables.orderId] });
    },
    onError: (error: Error) => {
      if (dev) console.error('[manualOverride]', error);
      toast.error('Override failed', { description: error.message, duration: 5000 });
    },
  });

  const processPayoutMutation = useMutation({
    mutationFn: (payload: ProcessPayoutPayload) => paymentFetchEngine.processPayout(payload),
    onSuccess: (data) => {
      toast.success(data.message || 'Payout disbursed successfully', { duration: 4000 });
      queryClient.invalidateQueries({ queryKey: ['adminPayouts'] });
    },
    onError: (error: Error) => {
      if (dev) console.error('[processPayout]', error);
      toast.error('Payout failed', { description: error.message, duration: 5000 });
    },
  });

  return {
    initiatePayment: initiateMutation.mutate,
    initiatePaymentAsync: initiateMutation.mutateAsync,
    isInitiating: initiateMutation.isPending,

    retryPayment: retryMutation.mutate,
    retryPaymentAsync: retryMutation.mutateAsync,
    isRetrying: retryMutation.isPending,

    cancelOrder: cancelMutation.mutate,
    cancelOrderAsync: cancelMutation.mutateAsync,
    isCancelling: cancelMutation.isPending,

    confirmDelivery: confirmDeliveryMutation.mutate,
    confirmDeliveryAsync: confirmDeliveryMutation.mutateAsync,
    isConfirmingDelivery: confirmDeliveryMutation.isPending,

    adminRefund: adminRefundMutation.mutate,
    adminRefundAsync: adminRefundMutation.mutateAsync,
    isAdminRefunding: adminRefundMutation.isPending,

    manualOverride: manualOverrideMutation.mutate,
    manualOverrideAsync: manualOverrideMutation.mutateAsync,
    isOverriding: manualOverrideMutation.isPending,

    processPayout: processPayoutMutation.mutate,
    processPayoutAsync: processPayoutMutation.mutateAsync,
    isProcessingPayout: processPayoutMutation.isPending,
  };
}
