// src/features/Payment/components/UssdPushModal.tsx
'use client';
import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Smartphone,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  X,
  ShieldCheck,
  Loader2,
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
  onSuccess: (data: { orderId: string; orderNumber: string }) => void;
  onClose: () => void;
}

export function UssdPushModal({
  open,
  orderId,
  orderNumber,
  amount,
  phone,
  onSuccess,
  onClose,
}: UssdPushModalProps) {
  const [payerPhone, setPayerPhone] = useState(phone);
  const [hasDispatchedPush, setHasDispatchedPush] = useState(Boolean(phone));
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [retryCount, setRetryCount] = useState(0);
  const [failedReason, setFailedReason] = useState<string | null>(null);

  const { isSuccess, isFailed } = usePaymentStatusQuery(
    orderNumber || orderId,
    open && hasDispatchedPush && !isRedirecting,
  );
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

  useEffect(() => {
    if (isSuccess) {
      handleSuccess();
    }
  }, [isSuccess, handleSuccess]);

  // 60-second countdown timer once USSD push is active
  useEffect(() => {
    if (!open || !hasDispatchedPush || isSuccess || isRedirecting) return;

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
  }, [open, retryCount, hasDispatchedPush, isSuccess, isRedirecting]);

  const handleDispatchOrRetry = async () => {
    if (retryCount >= 3) return;
    const cleanPhone = payerPhone.replace(/\D/g, '').slice(-9);
    if (cleanPhone.length < 9) {
      setFailedReason('Enter a valid 9-digit Cameroon Mobile Money number.');
      return;
    }

    setFailedReason(null);
    try {
      const payRes = await retryPaymentAsync({
        orderId: orderNumber || orderId,
        payload: { phone: cleanPhone },
      });

      const fallbackUrl =
        payRes.paymentUrl ||
        (payRes as unknown as { paymentLink?: string }).paymentLink;

      // Fallback: if Direct USSD push failed, auto-redirect to hosted checkout (no manual link)
      if (!payRes.directPay && fallbackUrl) {
        setIsRedirecting(true);
        window.location.assign(fallbackUrl);
        return;
      }

      setHasDispatchedPush(true);
      setRetryCount((prev) => prev + 1);
      setTimeLeft(60);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to send payment prompt. Please check your network.';
      setFailedReason(msg);
      setHasDispatchedPush(true);
    }
  };

  if (!open) return null;

  const displayFailure =
    failedReason ||
    (isFailed && hasDispatchedPush
      ? 'Payment could not be verified or was declined.'
      : null);
  const isTimedOut = hasDispatchedPush && timeLeft === 0 && !isSuccess;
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
          {isRedirecting ? (
            <div className="py-8 space-y-4">
              <Loader2 size={32} className="mx-auto animate-spin text-amber-500" />
              <h2 className="text-lg font-black text-neutral-900">
                Redirecting to Secure Payment…
              </h2>
              <p className="text-xs text-neutral-600">
                Opening Mobile Money checkout automatically. Please do not close this tab.
              </p>
            </div>
          ) : isSuccess ? (
            <div className="py-6 space-y-4">
              <div className="h-16 w-16 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                <CheckCircle2 size={36} />
              </div>
              <h2 className="text-xl font-black text-neutral-900 tracking-tight">
                Payment Verified!
              </h2>
              <p className="text-sm text-neutral-600">
                {amount.toLocaleString('fr-FR')} XAF held safely in Escrow. Your meal is being dispatched to the restaurant.
              </p>
            </div>
          ) : !hasDispatchedPush || showFailure ? (
            <div className="py-3 space-y-4 text-left">
              {showFailure && (
                <div className="flex items-start gap-2.5 p-3 bg-red-50 border border-red-200 rounded-[2px] text-xs text-red-700">
                  <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-600" />
                  <span>
                    {displayFailure ||
                      'The payment prompt timed out or was cancelled on your phone.'}
                  </span>
                </div>
              )}

              <div>
                <h2 className="text-base font-black text-neutral-900">
                  Authorize Mobile Money Payment
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Send a direct USSD prompt to your MTN MoMo or Orange Money number for{' '}
                  <strong className="text-neutral-900">
                    {amount.toLocaleString('fr-FR')} XAF
                  </strong>
                  .
                </p>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 block mb-1">
                  Mobile Money Phone Number
                </label>
                <div className="flex items-center border border-neutral-300 rounded-[2px] overflow-hidden focus-within:border-amber-500">
                  <span className="px-3 py-2 text-xs font-bold bg-neutral-100 text-neutral-600 border-r border-neutral-200">
                    +237
                  </span>
                  <input
                    type="tel"
                    value={payerPhone}
                    onChange={(e) =>
                      setPayerPhone(e.target.value.replace(/\D/g, '').slice(0, 9))
                    }
                    placeholder="670000000"
                    className="w-full px-3 py-2 text-sm font-mono text-neutral-900 focus:outline-none"
                  />
                </div>
              </div>

              {retryCount < 3 ? (
                <button
                  onClick={handleDispatchOrRetry}
                  disabled={isRetrying || payerPhone.replace(/\D/g, '').length < 9}
                  className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold uppercase tracking-wide bg-amber-500 hover:bg-amber-600 text-neutral-950 rounded-[2px] transition-colors disabled:opacity-50"
                >
                  <RotateCcw size={14} className={isRetrying ? 'animate-spin' : ''} />
                  {isRetrying
                    ? 'Sending USSD Prompt…'
                    : retryCount === 0
                      ? 'Send USSD Prompt to Phone'
                      : `Retry Payment Prompt (Attempt ${retryCount + 1} of 3)`}
                </button>
              ) : (
                <p className="text-xs font-semibold text-neutral-500 border border-neutral-200 bg-neutral-50 p-2 rounded-[2px] text-center">
                  Maximum retries (3/3) reached. Please contact support or place a new order.
                </p>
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
                  <span className="font-mono font-bold text-neutral-900">
                    +237 {payerPhone}
                  </span>
                  . Enter your Mobile Money PIN to authorize{' '}
                  <span className="font-bold text-neutral-950">
                    {amount.toLocaleString('fr-FR')} XAF
                  </span>
                  .
                </p>
              </div>

              {/* Countdown Bar */}
              <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-[2px] space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-neutral-500">
                    Waiting for PIN confirmation
                  </span>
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
