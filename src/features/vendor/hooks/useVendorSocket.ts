// src/features/vendor/hooks/useVendorSocket.ts
'use client';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getSocket } from '@/lib/socket';

/**
 * Connects Vendor dashboard to '/events' WebSocket namespace,
 * auto-refreshing active/history orders & analytics when new orders or escrow releases arrive.
 */
export function useVendorSocket() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = getSocket();

    const refreshOrders = () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-active-orders'] });
      queryClient.invalidateQueries({ queryKey: ['vendor-order-history'] });
      queryClient.invalidateQueries({ queryKey: ['vendor-analytics'] });
    };

    const onNewOrder = (payload?: { orderNumber?: string }) => {
      refreshOrders();
      toast.info(
        payload?.orderNumber
          ? `New order received: #${payload.orderNumber}`
          : 'New order received!',
      );
    };

    const onEscrowReleased = (payload?: { orderNumber?: string; amount?: number }) => {
      refreshOrders();
      toast.success(
        payload?.amount
          ? `Escrow cleared: ${Number(payload.amount).toLocaleString()} XAF`
          : 'Order escrow funds cleared!',
      );
    };

    socket.on('newOrder', onNewOrder);
    socket.on('orderStatusUpdated', refreshOrders);
    socket.on('deliveryStatusUpdated', refreshOrders);
    socket.on('deliveryCompleted', refreshOrders);
    socket.on('escrowReleased', onEscrowReleased);

    return () => {
      socket.off('newOrder', onNewOrder);
      socket.off('orderStatusUpdated', refreshOrders);
      socket.off('deliveryStatusUpdated', refreshOrders);
      socket.off('deliveryCompleted', refreshOrders);
      socket.off('escrowReleased', onEscrowReleased);
    };
  }, [queryClient]);
}
