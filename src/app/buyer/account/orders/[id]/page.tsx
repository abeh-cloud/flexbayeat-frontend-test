// src/app/(main)/buyer/account/orders/[id]/page.tsx
'use client';
import { useParams } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Store,
  MapPin,
  RotateCcw,
  ChevronLeft,
  Key,
  Bike,
  Navigation,
  X,
  Copy,
  Check,
} from 'lucide-react';
import { useOrderQuery } from '@/features/Buyer/hooks/useOrderQuery';
import { useOrderMutation } from '@/features/Buyer/hooks/useOrderMutation';
import { format } from 'date-fns';

// ── Status helpers ───────────────────────────────────────────────────────────

const STATUS_META: Record<string, { label: string; dot: string }> = {
  PENDING: { label: 'Pending', dot: 'bg-amber-400' },
  RIDER_ASSIGNED: { label: 'Rider assigned', dot: 'bg-blue-400' },
  ACCEPTED: { label: 'Accepted', dot: 'bg-blue-400' },
  PREPARING: { label: 'Preparing', dot: 'bg-blue-500' },
  READY_FOR_PICKUP: { label: 'Ready for pickup', dot: 'bg-emerald-400' },
  READY: { label: 'Ready', dot: 'bg-emerald-400' },
  OUT_FOR_DELIVERY: { label: 'Out for delivery', dot: 'bg-emerald-500' },
  DELIVERED: { label: 'Delivered', dot: 'bg-emerald-600' },
  REJECTED: { label: 'Rejected', dot: 'bg-red-400' },
  CANCELLED: { label: 'Cancelled', dot: 'bg-red-400' },
  PICKED_UP: { label: 'Picked up', dot: 'bg-emerald-500' },
};

function statusMeta(status: string | undefined) {
  return STATUS_META[status ?? ''] ?? { label: status ?? '—', dot: 'bg-zinc-300' };
}

function formatPrice(value: string): string {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString('fr-FR') : value;
}

function riderName(rider: { user?: { firstName?: string; lastName?: string }; firstName?: string; lastName?: string } | null | undefined): string {
  if (!rider) return 'Rider';
  if (rider.user?.firstName || rider.user?.lastName) return [rider.user.firstName, rider.user.lastName].filter(Boolean).join(' ');
  if (rider.firstName || rider.lastName) return [rider.firstName, rider.lastName].filter(Boolean).join(' ');
  return 'Rider';
}

// ── Location map modal ──────────────────────────────────────────────────────

function LocationModal({
  open,
  onClose,
  lat,
  lng,
  label,
}: {
  open: boolean;
  lat: number;
  lng: number;
  onClose: () => void;
  label?: string;
}) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  // Lock body scroll
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  const googleKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
  const hasGoogle = !!googleKey;

  const mapUrl = hasGoogle
    ? `https://www.google.com/maps/embed/v1/place?key=${googleKey}&q=${lat},${lng}&center=${lat},${lng}&zoom=15`
    : `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.005},${lat - 0.005},${lng + 0.005},${lat + 0.005}&layer=mapnik&marker=${lat},${lng}`;
  const dirUrl = hasGoogle
    ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    : `https://www.openstreetmap.org/directions?from=&to=${lat},${lng}`;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          {/* Card */}
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="relative w-full max-w-lg bg-white shadow-xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
              <div>
                <p className="text-sm font-semibold text-zinc-900">Rider location</p>
                {label && <p className="text-[11px] text-zinc-500 mt-0.5">{label}</p>}
              </div>
              <button
                onClick={onClose}
                className="p-1.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-50 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Map */}
            <div className="h-[350px] w-full bg-zinc-100">
              <iframe
                src={mapUrl}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                title="Rider location"
                loading="lazy"
              />
            </div>

            {/* Footer */}
            <div className="px-5 py-3 flex items-center justify-between">
              <p className="text-[11px] text-zinc-400">
                {lat.toFixed(6)}, {lng.toFixed(6)}
              </p>
              <a
                href={dirUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 hover:text-amber-700"
              >
                <Navigation size={12} />
                Get directions
              </a>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { order, isLoadingOrder, isErrorOrder, refetchOrder } = useOrderQuery(id);
  const { reorder, isReordering } = useOrderMutation();
  const [showLocation, setShowLocation] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyOtp = () => {
    if (!deliveryOtp) return;
    navigator.clipboard.writeText(deliveryOtp).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (isLoadingOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="h-12 bg-zinc-100 animate-pulse mb-6" />
        <div className="h-48 bg-zinc-100 animate-pulse" />
      </div>
    );
  }

  if (isErrorOrder || !order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-sm text-zinc-500">This order couldn&apos;t be found.</p>
        <Link href="/buyer/account/orders" className="mt-3 inline-block text-xs font-medium text-amber-600 hover:text-amber-700">
          Back to orders
        </Link>
      </div>
    );
  }

  const meta = statusMeta(order.status);
  const delivery = order.delivery;
  const deliveryOtp = delivery?.deliveryOtp;
  const rider = order.riderProfile;
  const hasRider = !!rider?.id;
  const hasLocation = hasRider && rider?.currentLatitude != null && rider?.currentLongitude != null;
  const isRiderActive = ['RIDER_ASSIGNED', 'PICKED_UP', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'].includes(order.status);

  // Open location modal — refetch for fresh coordinates
  const handleOpenLocation = () => {
    refetchOrder();
    setShowLocation(true);
  };

  return (
    <div className="max-w-3xl mx-auto py-8">
      {/* Back link */}
      <Link
        href="/buyer/account/orders"
        className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-600 mb-5 transition-colors"
      >
        <ChevronLeft size={13} />
        Orders
      </Link>

      {/* Header card */}
      <div className="bg-white border border-zinc-200/70 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {order.vendorProfile?.logoUrl ? (
              <img
                src={order.vendorProfile.logoUrl}
                alt={order.vendorProfile.businessName}
                className="w-10 h-10 rounded-[3px] object-cover shrink-0"
              />
            ) : (
              <div className="w-10 h-10 bg-amber-50 rounded-[3px] flex items-center justify-center shrink-0">
                <Store size={16} className="text-amber-500" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-base font-semibold text-zinc-900 truncate">
                {order.vendorProfile?.businessName ?? 'Restaurant'}
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                #{order.orderNumber?.slice(-6).toUpperCase()} · {format(new Date(order.createdAt), 'MMM d, yyyy')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${meta.dot} shrink-0`} />
            <span className="text-xs font-medium text-zinc-500">{meta.label}</span>
          </div>
        </div>
      </div>

      {/* Cancellation reason */}
      {(order.status === 'CANCELLED' || order.status === 'REJECTED') && order.cancellationReason && (
        <div className="bg-red-50 border border-red-200 px-4 py-3 mt-4">
          <p className="text-xs font-medium text-red-700">{order.cancellationReason}</p>
        </div>
      )}

      {/* Delivery OTP — only while the rider is actively delivering */}
      {deliveryOtp && !delivery.deliveryOtpVerified && (
        <div className="bg-blue-50/60 border border-blue-200 px-5 py-5 mt-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 bg-blue-100 rounded-[3px] flex items-center justify-center">
              <Key size={13} className="text-blue-600" />
            </div>
            <p className="text-xs font-semibold text-blue-700">Delivery code</p>
          </div>

          <div className="flex items-center gap-3">
            <p className="text-[32px] font-bold text-zinc-900 tracking-[0.2em] tabular-nums">
              {deliveryOtp}
            </p>
            <button
              onClick={copyOtp}
              className="p-2 text-blue-500 hover:text-blue-600 hover:bg-blue-100 transition-colors rounded-[3px]"
              title="Copy code"
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>

          <p className="text-xs text-blue-600 mt-2 leading-relaxed max-w-md">
            Share this code with your rider when they arrive. They&apos;ll enter it to
            confirm the delivery is complete. Don&apos;t share it before the rider is at your door.
          </p>
        </div>
      )}

      {order.riderProfileId && !deliveryOtp && (
        <div className="bg-zinc-50 border border-zinc-200 px-5 py-4 mt-4">
          <p className="text-sm text-zinc-500">
            Your rider will generate a delivery code once they&apos;ve picked up your order.
          </p>
        </div>
      )}

      {/* Rider info — only when a rider is assigned */}
      {hasRider && isRiderActive && (
        <section className="mt-5">
          <div className="bg-white border border-zinc-200/70 px-5 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 bg-blue-50 rounded-[3px] flex items-center justify-center shrink-0">
                  <Bike size={16} className="text-blue-500" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-zinc-900 truncate">
                      {riderName(rider)}
                    </p>
                    {rider.backgroundCheckDone && (
                      <img
                        src="/images/verified.png"
                        alt="Verified"
                        className="w-4 h-4 shrink-0"
                      />
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {rider.vehiclePlate && rider.vehicleModel
                      ? `${rider.vehiclePlate} · ${rider.vehicleModel}`
                      : rider.vehiclePlate || rider.vehicleModel || '—'}
                  </p>
                </div>
              </div>
              {hasLocation && (
                <button
                  onClick={handleOpenLocation}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
                >
                  <Navigation size={12} />
                  Live location
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Items */}
      <section className="mt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
          Items ({order.orderItems.length})
        </h2>
        <div className="bg-white border border-zinc-200/70 divide-y divide-zinc-100">
          {order.orderItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-zinc-800 truncate">
                  <span className="text-zinc-400">×{item.quantity}</span> {item.menuItemName}
                  {item.variantName && <span className="text-zinc-400"> · {item.variantName}</span>}
                </p>
                {item.notes && (
                  <p className="text-[11px] text-zinc-400 mt-0.5">{item.notes}</p>
                )}
              </div>
              <span className="text-sm font-semibold text-zinc-800 tabular-nums shrink-0 ml-3">
                {formatPrice(item.totalPrice)} XAF
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Delivery address */}
      <section className="mt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
          Delivery address
        </h2>
        <div className="bg-white border border-zinc-200/70 px-4 py-3 flex items-start gap-2.5">
          <MapPin size={14} className="text-zinc-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-zinc-800">{order.deliveryAddress.label}</p>
            <p className="text-xs text-zinc-500 mt-0.5">
              {order.deliveryAddress.addressLine1}
              {order.deliveryAddress.addressLine2 ? `, ${order.deliveryAddress.addressLine2}` : ''}, {order.deliveryAddress.city}
            </p>
          </div>
        </div>
      </section>

      {/* Special instructions */}
      {order.specialInstructions && (
        <section className="mt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
            Instructions
          </h2>
          <p className="text-sm text-zinc-600 bg-white border border-zinc-200/70 px-4 py-3">
            {order.specialInstructions}
          </p>
        </section>
      )}

      {/* Price breakdown */}
      <section className="mt-6">
        <div className="bg-white border border-zinc-200/70 px-4 py-3 space-y-2">
          <div className="flex items-center justify-between text-sm text-zinc-600">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatPrice(order.subtotal)} XAF</span>
          </div>
          <div className="flex items-center justify-between text-sm text-zinc-600">
            <span>Delivery fee</span>
            <span className="tabular-nums">{formatPrice(order.deliveryFee)} XAF</span>
          </div>
          <div className="flex items-center justify-between text-sm text-zinc-600">
            <span>Service fee</span>
            <span className="tabular-nums">{formatPrice(order.serviceFee)} XAF</span>
          </div>
          {Number(order.discount) > 0 && (
            <div className="flex items-center justify-between text-sm text-emerald-600">
              <span>Discount</span>
              <span className="tabular-nums">-{formatPrice(order.discount)} XAF</span>
            </div>
          )}
          <div className="flex items-center justify-between text-sm font-semibold text-zinc-900 pt-2 border-t border-zinc-100">
            <span>Total</span>
            <span className="tabular-nums">{formatPrice(order.total)} XAF</span>
          </div>
        </div>
      </section>

      {/* Reorder */}
      <button
        onClick={() => reorder(order.id)}
        disabled={isReordering}
        className="mt-6 w-full flex items-center justify-center gap-2 py-3 text-sm font-medium border border-zinc-200/70 bg-white text-zinc-700 hover:border-zinc-300 transition-colors disabled:opacity-40"
      >
        <RotateCcw size={14} />
        {isReordering ? 'Adding to cart…' : 'Reorder'}
      </button>

      {/* Location modal */}
      {hasLocation && (
        <LocationModal
          open={showLocation}
          onClose={() => setShowLocation(false)}
          lat={rider!.currentLatitude!}
          lng={rider!.currentLongitude!}
          label={riderName(rider)}
        />
      )}
    </div>
  );
}