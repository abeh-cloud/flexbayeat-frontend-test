// src/app/buyer/account/orders/[id]/page.tsx
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
  Star,
  XCircle,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useOrderQuery } from '@/features/Buyer/hooks/useOrderQuery';
import { useOrderMutation } from '@/features/Buyer/hooks/useOrderMutation';
import { orderFetchEngine } from '@/features/Buyer/services/orderFetchEngine';
import { DisputeIssueType } from '@/features/Buyer/types/order.types';
import { getStatusConfig } from '@/features/Buyer/utils/orderStatus';
import { getSocket } from '@/lib/socket';

function formatPrice(value: string | number): string {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString() : String(value);
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const DISPUTE_ISSUE_OPTIONS: { value: DisputeIssueType; label: string }[] = [
  { value: 'WRONG_ITEM', label: 'Wrong item received' },
  { value: 'MISSING_ITEM', label: 'Missing item(s)' },
  { value: 'POOR_QUALITY', label: 'Food quality / damaged' },
  { value: 'LATE_DELIVERY', label: 'Late delivery' },
  { value: 'NOT_DELIVERED', label: 'Order never delivered' },
  { value: 'RIDER_BEHAVIOUR', label: 'Rider behaviour' },
  { value: 'PAYMENT_ISSUE', label: 'Payment issue' },
  { value: 'OTHER', label: 'Other issue' },
];

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { order, isLoadingOrder, isErrorOrder } = useOrderQuery(id);
  const {
    reorder,
    isReordering,
    retryPaymentAsync,
    isRetryingPayment,
    cancelOrderAsync,
    isCancellingOrder,
    confirmDeliveryAsync,
    isConfirmingDelivery,
    openDisputeAsync,
    isOpeningDispute,
    submitReviewAsync,
    isSubmittingReview,
  } = useOrderMutation();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const [retryPhone, setRetryPhone] = useState('');
  const [showRetryInput, setShowRetryInput] = useState(false);
  const [ussdAwaitingMsg, setUssdAwaitingMsg] = useState<string | null>(null);
  const [isAutoRedirecting, setIsAutoRedirecting] = useState(false);

  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [disputeType, setDisputeType] = useState<DisputeIssueType>('WRONG_ITEM');
  const [disputeDesc, setDisputeDesc] = useState('');
  const [disputeFiles, setDisputeFiles] = useState<File[]>([]);

  const [vendorRating, setVendorRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Live 1-second clock tick for 2-minute cancellation & 48h dispute window (pure render)
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Poll payment status while waiting for USSD PIN on order detail page
  useEffect(() => {
    if (!ussdAwaitingMsg || !order?.orderNumber) return;
    const poll = setInterval(async () => {
      try {
        const res = await orderFetchEngine.checkPaymentStatus(order.orderNumber);
        if (res.paymentStatus === 'SUCCESS' || res.verified) {
          clearInterval(poll);
          setUssdAwaitingMsg(null);
          queryClient.invalidateQueries({ queryKey: ['orders'] });
          queryClient.invalidateQueries({ queryKey: ['order', id] });
        } else if (res.paymentStatus === 'FAILED') {
          clearInterval(poll);
          setUssdAwaitingMsg(null);
          queryClient.invalidateQueries({ queryKey: ['order', id] });
        }
      } catch {
        // keep polling quietly
      }
    }, 4000);
    return () => clearInterval(poll);
  }, [ussdAwaitingMsg, order?.orderNumber, id, queryClient]);
  useEffect(() => {
    const socket = getSocket();
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', id] });
    };

    const events = [
      'orderStatusUpdated',
      'deliveryStatusUpdated',
      'deliveryCompleted',
      'riderAssigned',
      'paymentSuccess',
      'paymentFailed',
      'paymentRefunded',
    ];
    events.forEach((evt) => socket.on(evt, refresh));
    return () => {
      events.forEach((evt) => socket.off(evt, refresh));
    };
  }, [id, queryClient]);

  if (isLoadingOrder) {
    return (
      <main className="max-w-3xl mx-auto px-4 lg:px-8 py-8">
        <div className="h-64 bg-neutral-100 animate-pulse rounded-[2px]" />
      </main>
    );
  }

  if (isErrorOrder || !order) {
    return (
      <main className="max-w-3xl mx-auto px-4 lg:px-8 py-16 text-center">
        <p className="text-sm text-neutral-500">This order couldn&apos;t be found.</p>
        <Link
          href="/buyer/account/orders"
          className="mt-3 inline-block text-sm text-amber-600 hover:text-amber-700"
        >
          Back to orders
        </Link>
      </main>
    );
  }

  const status = getStatusConfig(order.status);
  const paymentStatus = order.payment?.status ?? 'PENDING';
  const escrowStatus = order.escrow?.status;

  const secondsLeftToCancel = Math.max(
    0,
    120 - Math.floor((nowMs - new Date(order.createdAt).getTime()) / 1000),
  );

  const canCancel =
    secondsLeftToCancel > 0 &&
    order.status !== 'CANCELLED' &&
    order.status !== 'DELIVERED';

  const canRetryPayment =
    order.status !== 'CANCELLED' &&
    order.status !== 'REJECTED' &&
    (paymentStatus === 'FAILED' || paymentStatus === 'PENDING') &&
    (order.payment?.retryCount ?? 0) < 3;

  const canConfirmDelivery =
    order.status === 'DELIVERED' &&
    (!escrowStatus || escrowStatus === 'HELD') &&
    !order.dispute;

  const isWithin48hOfDelivery = order.deliveredAt
    ? nowMs - new Date(order.deliveredAt).getTime() <= 48 * 60 * 60 * 1000
    : true;

  const canOpenDispute =
    order.status === 'DELIVERED' && isWithin48hOfDelivery && !order.dispute;

  const canReview = order.status === 'DELIVERED' && !order.review;

  const handleCancelOrder = async () => {
    if (!cancelReason.trim()) return;
    await cancelOrderAsync({ orderId: order.id, reason: cancelReason.trim() });
    setShowCancelForm(false);
    setCancelReason('');
  };

  const handleRetryPayment = async () => {
    const payRes = await retryPaymentAsync({
      orderId: order.orderNumber,
      phone: retryPhone.trim() || undefined,
    });
    setShowRetryInput(false);

    const fallbackUrl = payRes.paymentUrl || payRes.paymentLink;
    // Fallback: if Direct USSD push failed, automatically redirect without showing a clickable link
    if (!payRes.directPay && fallbackUrl) {
      setIsAutoRedirecting(true);
      window.location.assign(fallbackUrl);
      return;
    }

    // Primary: USSD push sent to user's phone
    setUssdAwaitingMsg(payRes.message);
  };

  const handleOpenDispute = async () => {
    if (!disputeDesc.trim()) return;
    await openDisputeAsync({
      orderId: order.id,
      issueType: disputeType,
      description: disputeDesc.trim(),
      files: disputeFiles,
    });
    setShowDisputeForm(false);
    setDisputeDesc('');
    setDisputeFiles([]);
  };

  const handleReviewSubmit = async () => {
    await submitReviewAsync({
      orderId: order.id,
      payload: {
        vendorRating,
        comment: reviewComment.trim() || undefined,
      },
    });
    setReviewComment('');
  };

  return (
    <main className="max-w-4xl mx-auto px-4 lg:px-8 py-8">
      <Link
        href="/buyer/account/orders"
        className="text-sm font-semibold text-neutral-500 hover:text-neutral-900 transition-colors hover:underline"
      >
        ← Back to orders
      </Link>

      <div className="mt-6 md:mt-8 flex flex-col md:flex-row items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative h-12 w-12 shrink-0 bg-neutral-100 rounded-[2px] overflow-hidden">
            {order.vendorProfile.logoUrl ? (
              <Image
                src={order.vendorProfile.logoUrl}
                alt={order.vendorProfile.businessName}
                fill
                className="object-cover"
              />
            ) : null}
          </div>
          <div>
            <h1 className="text-lg font-black text-neutral-950">
              {order.vendorProfile.businessName}
            </h1>
            <p className="text-xs text-neutral-400">
              {order.orderNumber} · {formatDateTime(order.createdAt)}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 text-[10px] font-bold uppercase tracking-wide border rounded-[2px] px-2 py-1 ${status.className}`}
        >
          {status.label}
        </span>
      </div>

      {/* Payment & Escrow Protection Banner */}
      <section className="mt-5 border border-neutral-200 rounded-[2px] bg-white p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CreditCard size={16} className="text-neutral-500" />
          <div className="text-xs">
            <span className="font-bold text-neutral-800">Payment: </span>
            <span className="font-semibold text-neutral-600">
              {paymentStatus}
              {order.payment?.method ? ` (${order.payment.method})` : ''}
            </span>
          </div>
        </div>

        {escrowStatus && (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-[2px] px-2.5 py-1">
            <ShieldCheck size={14} />
            <span>Escrow: {escrowStatus}</span>
          </div>
        )}

        {canRetryPayment && (
          <button
            type="button"
            onClick={() => setShowRetryInput((prev) => !prev)}
            className="text-xs font-bold uppercase tracking-wide text-amber-600 hover:text-amber-700 underline"
          >
            {paymentStatus === 'FAILED' ? 'Retry Payment' : 'Pay Now via MoMo'}
          </button>
        )}
      </section>

      {isAutoRedirecting && (
        <div className="mt-3 border border-amber-200 bg-amber-50 rounded-[2px] p-3.5 flex items-center gap-2.5 text-xs text-amber-900">
          <Loader2 size={15} className="animate-spin text-amber-600 shrink-0" />
          <span className="font-semibold">
            Redirecting automatically to secure Mobile Money checkout...
          </span>
        </div>
      )}

      {ussdAwaitingMsg && !isAutoRedirecting && paymentStatus !== 'SUCCESS' && (
        <div className="mt-3 border border-amber-200 bg-amber-50 rounded-[2px] p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
          <PhoneCall size={15} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Check your phone to enter your Mobile Money PIN</p>
            <p>{ussdAwaitingMsg}</p>
          </div>
        </div>
      )}

      {showRetryInput && canRetryPayment && (
        <div className="mt-3 border border-amber-200 bg-amber-50/40 rounded-[2px] p-3 flex flex-col sm:flex-row gap-2">
          <input
            type="tel"
            value={retryPhone}
            onChange={(e) =>
              setRetryPhone(e.target.value.replace(/[^\d]/g, '').slice(0, 9))
            }
            placeholder="MoMo / Orange phone (e.g. 670000000)"
            className="flex-1 px-3 py-2 text-sm border border-neutral-200 rounded-[2px] bg-white"
          />
          <button
            type="button"
            onClick={handleRetryPayment}
            disabled={isRetryingPayment}
            className="px-4 py-2 text-xs font-bold uppercase tracking-wide bg-amber-500 text-white rounded-[2px] hover:bg-amber-600 disabled:opacity-50"
          >
            {isRetryingPayment ? 'Sending USSD...' : 'Send Payment Prompt'}
          </button>
        </div>
      )}

      {/* 2-Minute Cancellation Window */}
      {canCancel && (
        <section className="mt-4 border border-amber-200 bg-amber-50 rounded-[2px] p-3.5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-amber-900">
              Changed your mind? You can cancel with auto-refund for the next{' '}
              <span className="font-black">
                {Math.floor(secondsLeftToCancel / 60)}:
                {String(secondsLeftToCancel % 60).padStart(2, '0')}
              </span>
              .
            </p>
            <button
              type="button"
              onClick={() => setShowCancelForm((p) => !p)}
              className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:text-red-800"
            >
              <XCircle size={14} /> Cancel Order
            </button>
          </div>

          {showCancelForm && (
            <div className="mt-3 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason for cancellation"
                className="flex-1 px-3 py-2 text-sm border border-amber-300 rounded-[2px] bg-white"
              />
              <button
                type="button"
                onClick={handleCancelOrder}
                disabled={isCancellingOrder || !cancelReason.trim()}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wide bg-red-600 text-white rounded-[2px] hover:bg-red-700 disabled:opacity-50"
              >
                {isCancellingOrder ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Post-Delivery Escrow Release & Dispute Controls */}
      {(canConfirmDelivery || canOpenDispute) && (
        <section className="mt-4 border border-neutral-200 bg-white rounded-[2px] p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-neutral-900">
                Order Delivered — Everything look good?
              </h2>
              <p className="text-xs text-neutral-500">
                Confirm receipt to release escrow early, or report an issue within 48 hours.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {canConfirmDelivery && (
                <button
                  type="button"
                  onClick={() => confirmDeliveryAsync({ orderId: order.id })}
                  disabled={isConfirmingDelivery}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wide bg-emerald-600 text-white rounded-[2px] hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 size={14} />
                  {isConfirmingDelivery ? 'Confirming...' : 'Confirm Received'}
                </button>
              )}
              {canOpenDispute && (
                <button
                  type="button"
                  onClick={() => setShowDisputeForm((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wide border border-red-300 text-red-700 rounded-[2px] hover:bg-red-50"
                >
                  <AlertTriangle size={14} /> Report Issue / Dispute
                </button>
              )}
            </div>
          </div>

          {showDisputeForm && (
            <div className="pt-3 border-t border-neutral-100 space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                  Issue Type
                </label>
                <select
                  value={disputeType}
                  onChange={(e) =>
                    setDisputeType(e.target.value as DisputeIssueType)
                  }
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-[2px] bg-white"
                >
                  {DISPUTE_ISSUE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={disputeDesc}
                  onChange={(e) => setDisputeDesc(e.target.value)}
                  placeholder="Describe what went wrong..."
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-[2px]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-neutral-600 mb-1">
                  Evidence Photos (optional, up to 5)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) =>
                    setDisputeFiles(Array.from(e.target.files || []).slice(0, 5))
                  }
                  className="text-xs text-neutral-600"
                />
              </div>
              <button
                type="button"
                onClick={handleOpenDispute}
                disabled={isOpeningDispute || !disputeDesc.trim()}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wide bg-red-600 text-white rounded-[2px] hover:bg-red-700 disabled:opacity-50"
              >
                {isOpeningDispute
                  ? 'Submitting Dispute...'
                  : 'Submit Dispute & Freeze Escrow'}
              </button>
            </div>
          )}
        </section>
      )}

      {order.dispute && (
        <section className="mt-4 border border-orange-200 bg-orange-50 rounded-[2px] p-3.5 text-xs text-orange-900">
          <p className="font-bold">
            Active Dispute {order.dispute.ticketNumber ? `#${order.dispute.ticketNumber}` : ''} ·{' '}
            {order.dispute.status}
          </p>
          <p className="mt-1">{order.dispute.description}</p>
        </section>
      )}

      {order.status === 'CANCELLED' && order.cancellationReason && (
        <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-[2px] px-3 py-2">
          {order.cancellationReason}
        </p>
      )}

      <section className="mt-6">
        <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-700 mb-3">
          Items
        </h2>
        <div className="border border-neutral-200 rounded-[2px] divide-y divide-neutral-100 bg-white">
          {order.orderItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-neutral-900 truncate">
                  {item.quantity}× {item.menuItemName}
                  {item.variantName && (
                    <span className="text-neutral-400"> · {item.variantName}</span>
                  )}
                </p>
                {item.notes && (
                  <p className="text-xs text-neutral-500 mt-0.5">Note: {item.notes}</p>
                )}
              </div>
              <span className="shrink-0 text-sm font-bold text-neutral-950">
                {formatPrice(item.totalPrice)} CFA
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-700 mb-3">
          Delivery address
        </h2>
        <div className="flex items-start gap-2 border border-neutral-200 rounded-[2px] bg-white p-3">
          <MapPin size={15} className="text-neutral-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-neutral-900">
              {order.deliveryAddress.label}
            </p>
            <p className="text-xs text-neutral-500">
              {order.deliveryAddress.addressLine1}
              {order.deliveryAddress.addressLine2
                ? `, ${order.deliveryAddress.addressLine2}`
                : ''}
              , {order.deliveryAddress.city}
            </p>
          </div>
        </div>
      </section>

      {order.specialInstructions && (
        <section className="mt-6">
          <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-700 mb-3">
            Delivery instructions
          </h2>
          <p className="text-sm text-neutral-600 border border-neutral-200 rounded-[2px] bg-white p-3">
            {order.specialInstructions}
          </p>
        </section>
      )}

      <section className="mt-6 border border-neutral-200 rounded-[2px] bg-white p-4 space-y-2">
        <div className="flex items-center justify-between text-sm text-neutral-600">
          <span>Subtotal</span>
          <span>{formatPrice(order.subtotal)} CFA</span>
        </div>
        <div className="flex items-center justify-between text-sm text-neutral-600">
          <span>Delivery fee</span>
          <span>{formatPrice(order.deliveryFee)} CFA</span>
        </div>
        <div className="flex items-center justify-between text-sm text-neutral-600">
          <span>Service fee</span>
          <span>{formatPrice(order.serviceFee)} CFA</span>
        </div>
        {Number(order.taxes) > 0 && (
          <div className="flex items-center justify-between text-sm text-neutral-600">
            <span>Taxes</span>
            <span>{formatPrice(order.taxes)} CFA</span>
          </div>
        )}
        {Number(order.discount) > 0 && (
          <div className="flex items-center justify-between text-sm text-green-700">
            <span>Discount</span>
            <span>-{formatPrice(order.discount)} CFA</span>
          </div>
        )}
        <div className="flex items-center justify-between text-base font-black text-neutral-950 pt-2 border-t border-neutral-200">
          <span>Total</span>
          <span>{formatPrice(order.total)} CFA</span>
        </div>
      </section>

      {/* Post-Delivery Rating & Review */}
      {canReview && (
        <section className="mt-6 border border-neutral-200 rounded-[2px] bg-white p-4 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-700">
            Rate Your Order
          </h2>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setVendorRating(star)}
                className="p-1"
              >
                <Star
                  size={20}
                  className={
                    star <= vendorRating
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-neutral-300'
                  }
                />
              </button>
            ))}
          </div>
          <textarea
            rows={2}
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="Share your feedback about the meal (optional)"
            className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-[2px]"
          />
          <button
            type="button"
            onClick={handleReviewSubmit}
            disabled={isSubmittingReview}
            className="px-4 py-2 text-xs font-bold uppercase tracking-wide bg-neutral-950 text-white rounded-[2px] hover:bg-neutral-800 disabled:opacity-50"
          >
            {isSubmittingReview ? 'Submitting...' : 'Submit Review'}
          </button>
        </section>
      )}

      <button
        onClick={() => reorder(order.id)}
        disabled={isReordering}
        className="mt-6 w-full flex items-center justify-center gap-2 py-3 text-sm font-bold uppercase tracking-wide border border-neutral-300 rounded-[2px] text-neutral-700 hover:border-neutral-500 transition-colors disabled:opacity-50"
      >
        <RotateCcw size={15} />
        {isReordering ? 'Adding to cart...' : 'Reorder'}
      </button>
    </main>
  );
}