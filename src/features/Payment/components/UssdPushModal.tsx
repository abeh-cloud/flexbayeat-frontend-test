// src/features/Payment/components/UssdPushModal.tsx
'use client';
import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Smartphone,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RotateCcw,
  X,
  ShieldCheck,
} from 'lucide-react';
import { usePaymentStatusQuery } from '../hooks/usePaymentStatusQuery';
import { usePaymentSocket } from '../hooks/usePaymentSocket';
import { usePaymentMutation } from '../hooks/usePaymentMutation';

interface UssdPushModalProps {
  open: boolean;
  orderId: string;
  orderNumber: string;
  amount: number;
  phone: string;
  paymentUrl?: string;
  onSuccess: (data: { orderId: string; orderNumber: string }) => void;
  onClose: () => void;
}

export function UssdPushModal({
  open,
  orderId,
  orderNumber,
  amount,
  phone,
  paymentUrl,
  onSuccess,
  onClose,
}: UssdPushModalProps) {
  const [timeLeft, setTimeLeft] = useState(60);
  const [retryCount, setRetryCount] = useState(1);
  const [failedReason, setFailedReason] = useState<string | null>(null);

  const { isSuccess, isFailed } = usePaymentStatusQuery(orderNumber || orderId, open);
  const { retryPaymentAsync, isRetrying } = usePaymentMutation();

  const handleSuccess = useCallback(() => {
    onSuccess({ orderId, orderNumber });
  }, [onSuccess, orderId, orderNumber]);

  // WebSocket listeners
  usePaymentSocket({
    onPaymentSuccess: (data) => {
      if (data.orderId === orderId || data.orderNumber === orderNumber) {
        handleSuccess();
      }
    },
    onPaymentFailed: (data) => {
      if (data.orderId === orderId || data.orderNumber === orderNumber) {
        setFailedReason(data.reason || 'Transaction declined or timed out.');
      }
    },
  });

  // Check query success status
  useEffect(() => {
    if (isSuccess) {
      handleSuccess();
    }
  }, [isSuccess, handleSuccess]);

  // 60-second countdown timer
  useEffect(() => {
    if (!open || isSuccess) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [open, retryCount, isSuccess]);

  const handleRetry = async () => {
    if (retryCount >= 3) return;
    setFailedReason(null);
    try {
      await retryPaymentAsync({ orderId: orderNumber || orderId, payload: { phone } });
      setRetryCount((prev) => prev + 1);
      setTimeLeft(60);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to retry payment. Please check your network.';
      setFailedReason(msg);
    }
  };

  if (!open) return null;

  const displayFailure = failedReason || (isFailed ? 'Payment could not be verified or was declined.' : null);
  const isTimedOut = timeLeft === 0 && !isSuccess;
  const showFailure = displayFailure !== null || isTimedOut;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="w-full max-w-md bg-white border border-neutral-200 shadow-xl rounded-[2px] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100 bg-neutral-50/50">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-neutral-500">
              Order {orderNumber || orderId}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-700 p-1 transition-colors"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 text-center">
          {isSuccess ? (
            <div className="py-6 space-y-4">
              <div className="h-16 w-16 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 animate-in zoom-in-50">
                <CheckCircle2 size={36} />
              </div>
              <h2 className="text-xl font-black text-neutral-900 tracking-tight">Payment Verified!</h2>
              <p className="text-sm text-neutral-600">
                {amount.toLocaleString('fr-FR')} XAF held safely in Escrow. Your meal is being dispatched to the restaurant.
              </p>
            </div>
          ) : showFailure ? (
            <div className="py-4 space-y-4">
              <div className="h-14 w-14 mx-auto rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
                <AlertCircle size={30} />
              </div>
              <div>
                <h2 className="text-lg font-black text-neutral-900 tracking-tight">Payment Not Completed</h2>
                <p className="text-xs text-neutral-600 mt-1">
                  {displayFailure || 'The payment prompt timed out or was cancelled on your phone.'}
                </p>
              </div>

              {retryCount < 3 ? (
                <div className="pt-2 space-y-2">
                  <button
                    onClick={handleRetry}
                    disabled={isRetrying}
                    className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold uppercase tracking-wide bg-amber-500 hover:bg-amber-600 text-neutral-950 rounded-[2px] transition-colors disabled:opacity-50"
                  >
                    <RotateCcw size={14} className={isRetrying ? 'animate-spin' : ''} />
                    {isRetrying ? 'Retrying…' : `Retry Payment Prompt (Attempt ${retryCount + 1} of 3)`}
                  </button>
                </div>
              ) : (
                <p className="text-xs font-semibold text-neutral-500 border border-neutral-200 bg-neutral-50 p-2 rounded-[2px]">
                  Maximum retries (3/3) reached. Please switch payment method or try with web checkout.
                </p>
              )}

              {paymentUrl && (
                <a
                  href={paymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-neutral-800 hover:text-neutral-950 underline pt-1"
                >
                  <span>Pay via Fapshi Secure Web Portal</span>
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
          ) : (
            <div className="py-4 space-y-5">
              {/* Phone illustration & spinner */}
              <div className="relative h-20 w-20 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-2 border-amber-200 border-t-amber-500 animate-spin" />
                <div className="h-14 w-14 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
                  <Smartphone size={26} />
                </div>
              </div>

              <div>
                <h2 className="text-lg font-black text-neutral-900 tracking-tight">
                  Check Your Phone
                </h2>
                <p className="text-xs text-neutral-600 mt-1 max-w-xs mx-auto">
                  A USSD PIN prompt has been sent to{' '}
                  <span className="font-mono font-bold text-neutral-900">+237 {phone}</span>. Please enter your Mobile Money PIN to authorize{' '}
                  <span className="font-bold text-neutral-950">{amount.toLocaleString('fr-FR')} XAF</span>.
                </p>
              </div>

              {/* Countdown Bar */}
              <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-[2px] space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-neutral-500">Waiting for PIN confirmation</span>
                  <span className="font-mono font-bold tabular-nums text-amber-600">
                    {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:
                    {String(timeLeft % 60).padStart(2, '0')}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-neutral-200 rounded-[1px] overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-all duration-1000 ease-linear"
                    style={{ width: `${(timeLeft / 60) * 100}%` }}
                  />
                </div>
              </div>

              {/* Fallback hosted pay */}
              {paymentUrl && (
                <div className="pt-1">
                  <p className="text-[11px] text-neutral-400">Didn&apos;t receive the prompt?</p>
                  <a
                    href={paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-neutral-700 hover:text-neutral-950 underline mt-0.5"
                  >
                    <span>Click here to pay via web browser</span>
                    <ExternalLink size={11} />
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Guarantee */}
        <div className="px-5 py-3 border-t border-neutral-100 bg-neutral-50 text-[11px] text-neutral-500 flex items-center justify-center gap-2">
          <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
          <span>Flexbay Escrow Protection: Funds released only after delivery</span>
        </div>
      </motion.div>
    </div>
  );
}
