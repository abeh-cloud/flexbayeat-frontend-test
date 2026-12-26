// src/features/Rider/hooks/useRiderSocket.ts
'use client';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSocket } from '@/lib/socket';

/**
 * Listens to rider-related socket.io events and invalidates
 * relevant React Query caches so the UI stays in sync.
 */
export function useRiderSocket() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = getSocket();

    const invalidate = (...keys: string[][]) => {
      keys.forEach((key) => {
        queryClient.invalidateQueries({ queryKey: key });
      });
    };

    const onAccepted = () => {
      invalidate(
        ['rider-available-deliveries'],
        ['rider-assigned-deliveries'],
      );
    };

    const onDeclined = () => {
      invalidate(['rider-available-deliveries']);
    };

    const onStatusUpdated = () => {
      invalidate(['rider-assigned-deliveries'], ['rider-available-deliveries']);
    };

    const onCompleted = () => {
      invalidate(
        ['rider-assigned-deliveries'],
        ['rider-available-deliveries'],
      );
    };

    const onPickedUp = () => {
      invalidate(['rider-assigned-deliveries']);
    };

    const events: Array<[string, () => void]> = [
      ['newDeliveryTask', onAccepted],
      ['riderAssigned', onAccepted],
      ['deliveryReassigned', onAccepted],
      ['deliveryStatusUpdated', onStatusUpdated],
      ['deliveryCompleted', onCompleted],
      ['earningUpdated', onCompleted],
      ['payoutStatusUpdated', onCompleted],
      ['delivery.accepted', onAccepted],
      ['delivery.declined', onDeclined],
      ['delivery.status.updated', onStatusUpdated],
      ['delivery.completed', onCompleted],
      ['delivery.picked_up', onPickedUp],
    ];

    events.forEach(([evt, handler]) => socket.on(evt, handler));

    return () => {
      events.forEach(([evt, handler]) => socket.off(evt, handler));
    };
  }, [queryClient]);
}