// src/features/Payment/components/OrderCancellationTimer.tsx
'use client';
import { useState, useEffect } from 'react';
import { Clock, AlertTriangle, X } from 'lucide-react';
import { usePaymentMutation } from '../hooks/usePaymentMutation';

interface OrderCancellationTimerProps {
  orderId: string;
  orderNumber: string;
  createdAt: string | Date;
  orderStatus: string;
  paymentStatus?: string | null;
  onCancelled?: () => void;
}

const getInitialRemaining = (createdAt: string | Date): number | null => {
  const createdTime = new Date(createdAt).getTime();
  if (isNaN(createdTime)) return null;
  const elapsedSeconds = Math.floor((Date.now() - createdTime) / 1000);
  const remaining = 120 - elapsedSeconds;
  return remaining > 0 ? remaining : 0;
};

export function OrderCancellationTimer({
  orderId,
  orderNumber,
  createdAt,
  orderStatus,
  paymentStatus,
  onCancelled,
}: OrderCancellationTimerProps) {
  const { cancelOrderAsync, isCancelling } = usePaymentMutation();
  const [showConfirm, setShowConfirm] = useState(false);
  const [reason, setReason] = useState('Placed order by mistake');
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(() =>
    getInitialRemaining(createdAt)
  );

  // Countdown timer interval
  useEffect(() => {
    const interval = setInterval(() => {
      const createdTime = new Date(createdAt).getTime();
      if (isNaN(createdTime)) {
        setSecondsRemaining(null);
        return;
      }
      const elapsedSeconds = Math.floor((Date.now() - createdTime) / 1000);
      const remaining = 120 - elapsedSeconds;
      setSecondsRemaining(remaining > 0 ? remaining : 0);
    }, 1000);

    return () => clearInterval(interval);
  }, [createdAt]);

  // Only eligible if < 120s, and order is not already cancelled / delivered
  if (
    secondsRemaining === null ||
    secondsRemaining <= 0 ||
    orderStatus === 'CANCELLED' ||
    orderStatus === 'DELIVERED' ||
    orderStatus === 'REJECTED'
  ) {
    return null;
  }

  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const handleConfirmCancel = async () => {
    try {
      await cancelOrderAsync({ orderId: orderNumber || orderId, reason });
      setShowConfirm(false);
      onCancelled?.();
    } catch {
      // error handled in mutation toast
    }
  };

  return (
    <div className="bg-amber-50/70 border border-amber-200/80 p-4 rounded-[2px] transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Clock size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-950">
                2-Minute Grace Period Active
              </span>
              <span className="font-mono text-xs font-bold tabular-nums text-amber-800 bg-amber-100/80 px-1.5 py-0.5 rounded-[2px]">
                {formattedTime} remaining
              </span>
            </div>
            <p className="text-xs text-amber-800/90 mt-0.5">
              You can cancel this order now for an instant 100% refund from Escrow.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowConfirm(true)}
          className="shrink-0 text-xs font-bold uppercase tracking-wider px-3 py-1.5 bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 transition-colors rounded-[2px] self-start sm:self-auto"
        >
          Cancel Order
        </button>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white border border-neutral-200 shadow-xl rounded-[2px] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
              <div className="flex items-center gap-2 text-red-600">
                <AlertTriangle size={16} />
                <h3 className="text-sm font-bold uppercase tracking-wider">Cancel Order</h3>
              </div>
              <button
                onClick={() => setShowConfirm(false)}
                className="text-neutral-400 hover:text-neutral-700"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-neutral-600 leading-relaxed">
              Are you sure you want to cancel order <span className="font-mono font-bold text-neutral-900">{orderNumber || orderId}</span>?
              {paymentStatus === 'SUCCESS' ? (
                <span className="block mt-1 font-semibold text-emerald-700">
                  Your payment will be automatically refunded from Escrow back to your Mobile Money account immediately.
                </span>
              ) : (
                ' No charges will be made.'
              )}
            </p>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-neutral-600">Reason for cancellation</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full text-xs bg-white border border-neutral-300 rounded-[2px] p-2 focus:outline-hidden focus:border-neutral-950"
              >
                <option value="Placed order by mistake">Placed order by mistake</option>
                <option value="Selected wrong delivery address">Selected wrong delivery address</option>
                <option value="Need to change items">Need to change items</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowConfirm(false)}
                className="px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900"
              >
                Keep Order
              </button>
              <button
                onClick={handleConfirmCancel}
                disabled={isCancelling}
                className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider bg-red-600 hover:bg-red-700 text-white rounded-[2px] transition-colors disabled:opacity-50 flex items-center gap-1.5"
              >
                {isCancelling ? 'Cancelling…' : 'Yes, Cancel & Refund'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
