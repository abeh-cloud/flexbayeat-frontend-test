// src/features/Payment/hooks/usePaymentSocket.ts
'use client';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSocket } from '@/lib/socket';

interface PaymentSocketCallbacks {
  onPaymentSuccess?: (data: { orderId: string; orderNumber: string; amount: number; transId: string }) => void;
  onPaymentFailed?: (data: { orderId: string; orderNumber: string; reason: string }) => void;
  onPaymentRefunded?: (data: { orderId: string; orderNumber: string; refundAmount: number; isFull: boolean; reason?: string }) => void;
  onEscrowReleased?: (data: { orderId: string; orderNumber: string; amount: number; releasedAt: string }) => void;
}

export function usePaymentSocket(callbacks?: PaymentSocketCallbacks) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = getSocket();

    const handlePaymentSuccess = (data: { orderId: string; orderNumber: string; amount: number; transId: string }) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', data.orderId] });
      queryClient.invalidateQueries({ queryKey: ['order', data.orderNumber] });
      queryClient.invalidateQueries({ queryKey: ['paymentStatus', data.orderId] });
      queryClient.invalidateQueries({ queryKey: ['paymentStatus', data.orderNumber] });
      queryClient.invalidateQueries({ queryKey: ['paymentDetails', data.orderId] });
      queryClient.invalidateQueries({ queryKey: ['paymentDetails', data.orderNumber] });

      callbacks?.onPaymentSuccess?.(data);
    };

    const handlePaymentFailed = (data: { orderId: string; orderNumber: string; reason: string }) => {
      queryClient.invalidateQueries({ queryKey: ['paymentStatus', data.orderId] });
      queryClient.invalidateQueries({ queryKey: ['paymentStatus', data.orderNumber] });

      callbacks?.onPaymentFailed?.(data);
    };

    const handlePaymentRefunded = (data: { orderId: string; orderNumber: string; refundAmount: number; isFull: boolean; reason?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', data.orderId] });
      queryClient.invalidateQueries({ queryKey: ['order', data.orderNumber] });
      queryClient.invalidateQueries({ queryKey: ['paymentDetails', data.orderId] });

      callbacks?.onPaymentRefunded?.(data);
    };

    const handleEscrowReleased = (data: { orderId: string; orderNumber: string; amount: number; releasedAt: string }) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', data.orderId] });
      queryClient.invalidateQueries({ queryKey: ['paymentDetails', data.orderId] });

      callbacks?.onEscrowReleased?.(data);
    };

    socket.on('paymentSuccess', handlePaymentSuccess);
    socket.on('paymentFailed', handlePaymentFailed);
    socket.on('paymentRefunded', handlePaymentRefunded);
    socket.on('escrowReleased', handleEscrowReleased);

    return () => {
      socket.off('paymentSuccess', handlePaymentSuccess);
      socket.off('paymentFailed', handlePaymentFailed);
      socket.off('paymentRefunded', handlePaymentRefunded);
      socket.off('escrowReleased', handleEscrowReleased);
    };
  }, [queryClient, callbacks]);
}
