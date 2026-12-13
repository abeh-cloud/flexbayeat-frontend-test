// src/features/Buyer/hooks/useOrderMutation.ts
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { orderFetchEngine } from '../services/orderFetchEngine';
import {
  CheckoutPayload,
  CreateDisputePayload,
  InitiatePaymentPayload,
  ReviewPayload,
} from '../types/order.types';

const dev = process.env.NODE_ENV === 'development';

export function useOrderMutation() {
  const queryClient = useQueryClient();

  const invalidateOrders = (orderId?: string) => {
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    if (orderId) {
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
    }
  };

  const checkoutMutation = useMutation({
    mutationFn: (payload: CheckoutPayload) => orderFetchEngine.checkout(payload),
    onSuccess: () => {
      toast.success('Order placed', { duration: 4000 });
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (error: Error) => {
      if (dev) console.error('[checkout]', error);
      toast.error('Checkout failed', { description: error.message, duration: 6000 });
    },
  });

  const initiatePaymentMutation = useMutation({
    mutationFn: (payload: InitiatePaymentPayload) =>
      orderFetchEngine.initiatePayment(payload),
    onSuccess: (data) => {
      toast.info('Payment initiated', {
        description: data.message,
        duration: 6000,
      });
      invalidateOrders();
    },
    onError: (error: Error) => {
      if (dev) console.error('[initiatePayment]', error);
      toast.error('Payment initiation failed', {
        description: error.message,
        duration: 6000,
      });
    },
  });

  const retryPaymentMutation = useMutation({
    mutationFn: ({ orderId, phone }: { orderId: string; phone?: string }) =>
      orderFetchEngine.retryPayment(orderId, phone),
    onSuccess: (data, variables) => {
      toast.info('Payment retry sent', { description: data.message });
      invalidateOrders(variables.orderId);
    },
    onError: (error: Error) => {
      toast.error('Payment retry failed', { description: error.message });
    },
  });

  const cancelOrderMutation = useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason: string }) =>
      orderFetchEngine.cancelOrder(orderId, reason),
    onSuccess: (data, variables) => {
      toast.success('Order cancelled', { description: data.message });
      invalidateOrders(variables.orderId);
    },
    onError: (error: Error) => {
      toast.error('Could not cancel order', { description: error.message });
    },
  });

  const confirmDeliveryMutation = useMutation({
    mutationFn: ({ orderId, notes }: { orderId: string; notes?: string }) =>
      orderFetchEngine.confirmDelivery(orderId, notes),
    onSuccess: (_, variables) => {
      toast.success('Delivery confirmed! Escrow released to vendor & rider.');
      invalidateOrders(variables.orderId);
    },
    onError: (error: Error) => {
      toast.error('Could not confirm delivery', { description: error.message });
    },
  });

  const openDisputeMutation = useMutation({
    mutationFn: (payload: CreateDisputePayload) =>
      orderFetchEngine.openDispute(payload),
    onSuccess: (_, variables) => {
      toast.success('Dispute ticket opened. Escrow funds have been frozen.');
      invalidateOrders(variables.orderId);
    },
    onError: (error: Error) => {
      toast.error('Failed to open dispute', { description: error.message });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: (orderId: string) => orderFetchEngine.reorder(orderId),
    onSuccess: () => {
      toast.success('Items added to cart', { duration: 4000 });
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
    onError: (error: Error) => {
      if (dev) console.error('[reorder]', error);
      toast.error('Failed to reorder', { description: error.message, duration: 6000 });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: ({ orderId, payload }: { orderId: string; payload: ReviewPayload }) =>
      orderFetchEngine.review(orderId, payload),
    onSuccess: (_, variables) => {
      toast.success('Review submitted', { duration: 4000 });
      invalidateOrders(variables.orderId);
    },
    onError: (error: Error) => {
      if (dev) console.error('[review]', error);
      toast.error('Failed to submit review', { description: error.message, duration: 6000 });
    },
  });

  return {
    checkout: checkoutMutation.mutate,
    checkoutAsync: checkoutMutation.mutateAsync,
    isCheckingOut: checkoutMutation.isPending,

    initiatePaymentAsync: initiatePaymentMutation.mutateAsync,
    isInitiatingPayment: initiatePaymentMutation.isPending,

    retryPaymentAsync: retryPaymentMutation.mutateAsync,
    isRetryingPayment: retryPaymentMutation.isPending,

    cancelOrderAsync: cancelOrderMutation.mutateAsync,
    isCancellingOrder: cancelOrderMutation.isPending,

    confirmDeliveryAsync: confirmDeliveryMutation.mutateAsync,
    isConfirmingDelivery: confirmDeliveryMutation.isPending,

    openDisputeAsync: openDisputeMutation.mutateAsync,
    isOpeningDispute: openDisputeMutation.isPending,

    reorder: reorderMutation.mutate,
    isReordering: reorderMutation.isPending,

    submitReview: reviewMutation.mutate,
    submitReviewAsync: reviewMutation.mutateAsync,
    isSubmittingReview: reviewMutation.isPending,
  };
}