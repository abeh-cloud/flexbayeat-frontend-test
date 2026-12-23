// src/app/buyer/account/orders/[id]/page.tsx
"use client";
import { useParams } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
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
  Receipt,
} from "lucide-react";
import { useOrderQuery } from "@/features/Buyer/hooks/useOrderQuery";
import { useOrderMutation } from "@/features/Buyer/hooks/useOrderMutation";
import { format, formatDistanceToNow } from "date-fns";
import {
  EscrowStatusBadge,
  OrderCancellationTimer,
  ConfirmDeliveryModal,
  DigitalReceiptDrawer,
  UssdPushModal,
} from "@/features/Payment";

const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
if (typeof window !== "undefined" && GOOGLE_MAPS_KEY) {
  setOptions({ key: GOOGLE_MAPS_KEY, v: "weekly" });
}

// ── Status helpers ───────────────────────────────────────────────────────────

const STATUS_META: Record<string, { label: string; dot: string }> = {
  PENDING: { label: "Pending", dot: "bg-amber-400" },
  RIDER_ASSIGNED: { label: "Rider assigned", dot: "bg-blue-400" },
  ACCEPTED: { label: "Accepted", dot: "bg-blue-400" },
  PREPARING: { label: "Preparing", dot: "bg-blue-500" },
  READY_FOR_PICKUP: { label: "Ready for pickup", dot: "bg-emerald-400" },
  READY: { label: "Ready", dot: "bg-emerald-400" },
  OUT_FOR_DELIVERY: { label: "Out for delivery", dot: "bg-emerald-500" },
  DELIVERED: { label: "Delivered", dot: "bg-emerald-600" },
  REJECTED: { label: "Rejected", dot: "bg-red-400" },
  CANCELLED: { label: "Cancelled", dot: "bg-red-400" },
  PICKED_UP: { label: "Picked up", dot: "bg-emerald-500" },
};

function statusMeta(status: string | undefined) {
  return (
    STATUS_META[status ?? ""] ?? { label: status ?? "—", dot: "bg-zinc-300" }
  );
}

function formatPrice(value: string | number): string {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString("fr-FR") : String(value);
}

function riderName(
  rider:
    | {
        user?: { firstName?: string; lastName?: string };
        firstName?: string;
        lastName?: string;
      }
    | null
    | undefined,
): string {
  if (!rider) return "Rider";
  if (rider.user?.firstName || rider.user?.lastName)
    return [rider.user.firstName, rider.user.lastName]
      .filter(Boolean)
      .join(" ");
  if (rider.firstName || rider.lastName)
    return [rider.firstName, rider.lastName].filter(Boolean).join(" ");
  return "Rider";
}

// ── Location map modal ──────────────────────────────────────────────────────

function LocationModal({
  open,
  onClose,
  lat,
  lng,
  pickupLat,
  pickupLng,
  dropLat,
  dropLng,
  lastLocationAt,
  label,
}: {
  open: boolean;
  lat: number;
  lng: number;
  pickupLat?: number | null;
  pickupLng?: number | null;
  dropLat?: number | null;
  dropLng?: number | null;
  lastLocationAt?: string | Date | null;
  onClose: () => void;
  label?: string;
}) {
  const modalRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const [mapError, setMapError] = useState<string | null>(() =>
    !GOOGLE_MAPS_KEY ? "Google Maps is not configured." : null
  );
  const [mapLoading, setMapLoading] = useState(() => !!GOOGLE_MAPS_KEY);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 640px)").matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !mapContainerRef.current || !GOOGLE_MAPS_KEY) return;

    let cancelled = false;

    Promise.all([importLibrary("maps"), importLibrary("marker")])
      .then(([mapsLibrary, markerLibrary]) => {
        const container = mapContainerRef.current;
        if (cancelled || !container || !container.isConnected) return;

        const { Map } = mapsLibrary as google.maps.MapsLibrary;
        const { AdvancedMarkerElement, PinElement } =
          markerLibrary as google.maps.MarkerLibrary;

        const points = [
          { lat, lng, title: "Rider location", label: "R" },
          ...(pickupLat != null && pickupLng != null
            ? [
                {
                  lat: pickupLat,
                  lng: pickupLng,
                  title: "Pickup location",
                  label: "P",
                },
              ]
            : []),
          ...(dropLat != null && dropLng != null
            ? [
                {
                  lat: dropLat,
                  lng: dropLng,
                  title: "Drop-off location",
                  label: "D",
                },
              ]
            : []),
        ];

        const map = new Map(container, {
          center: { lat, lng },
          zoom: 15,
          mapId: process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || "DEMO_MAP_ID",
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          clickableIcons: false,
        });
        mapRef.current = map;

        markersRef.current = points.map((point) => {
          const pin = new PinElement({
            glyphText: point.label,
            background: point.label === "R" ? "#2563eb" : "#f59e0b",
            borderColor: point.label === "R" ? "#1d4ed8" : "#d97706",
            glyphColor: "#ffffff",
          });

          return new AdvancedMarkerElement({
            map,
            position: { lat: point.lat, lng: point.lng },
            title: point.title,
            content: pin.element,
          });
        });

        const uniquePoints = points.filter(
          (point, index, all) =>
            all.findIndex(
              (item) => item.lat === point.lat && item.lng === point.lng,
            ) === index,
        );

        if (uniquePoints.length > 1) {
          const bounds = new google.maps.LatLngBounds();
          uniquePoints.forEach((point) => bounds.extend(point));
          map.fitBounds(bounds, 64);
        }

        if (!cancelled) setMapLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setMapError("Google Maps could not be loaded.");
          setMapLoading(false);
        }
      });

    return () => {
      cancelled = true;
      markersRef.current.forEach((marker) => {
        marker.map = null;
      });
      markersRef.current = [];
      mapRef.current = null;
    };
  }, [open, lat, lng, pickupLat, pickupLng, dropLat, dropLng]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  const destinationLat = dropLat ?? lat;
  const destinationLng = dropLng ?? lng;
  const dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${destinationLat},${destinationLng}`;

  return (
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-0 z-50 flex ${
            isMobile ? "items-end" : "items-center justify-center p-4"
          }`}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          {/* Card / Sheet */}
          <motion.div
            ref={modalRef}
            drag={isMobile ? "y" : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.5 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100) onClose();
            }}
            initial={
              isMobile ? { y: "100%" } : { opacity: 0, scale: 0.95, y: 12 }
            }
            animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={
              isMobile ? { y: "100%" } : { opacity: 0, scale: 0.95, y: 12 }
            }
            transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
            className={
              isMobile
                ? "relative w-full bg-white shadow-xl flex flex-col overflow-hidden rounded-t-2xl max-h-[90dvh]"
                : "relative w-full max-w-lg bg-white shadow-xl flex flex-col overflow-hidden rounded-xl"
            }
          >
            {isMobile && (
              <div className="flex justify-center pt-2.5 pb-1">
                <div className="w-9 h-1 rounded-full bg-zinc-300" />
              </div>
            )}

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  Rider location
                </p>
                {label && (
                  <p className="text-[11px] text-zinc-500 mt-0.5">{label}</p>
                )}
              </div>
              <button
                onClick={onClose}
                className="p-2.5 -mr-1.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-50 transition-colors rounded-full"
              >
                <X size={16} />
              </button>
            </div>

            {/* Map */}
            <div className="relative h-[350px] w-full bg-zinc-100">
              <div ref={mapContainerRef} className="h-full w-full" />
              {mapLoading && !mapError && (
                <div className="absolute inset-0 flex items-center justify-center bg-zinc-100">
                  <div className="w-6 h-6 border-2 border-zinc-300 border-t-amber-500 rounded-full animate-spin" />
                </div>
              )}
              {mapError && (
                <div className="absolute inset-0 flex items-center justify-center px-6 text-center bg-zinc-100">
                  <p className="text-xs text-zinc-500">{mapError}</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-zinc-400">
                  {lat.toFixed(6)}, {lng.toFixed(6)}
                </p>
                {lastLocationAt && (
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Updated{" "}
                    {formatDistanceToNow(new Date(lastLocationAt), {
                      addSuffix: true,
                    })}
                  </p>
                )}
              </div>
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
  const { order, isLoadingOrder, isErrorOrder, refetchOrder } =
    useOrderQuery(id);
  const { reorder, isReordering } = useOrderMutation();
  const [showLocation, setShowLocation] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showConfirmDelivery, setShowConfirmDelivery] = useState(false);
  const [showRetryModal, setShowRetryModal] = useState(false);

  const copyOtp = () => {
  if (!deliveryOtp) return;
  navigator.clipboard
    .writeText(deliveryOtp)
    .then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    })
    .catch(() => {
      // don't set copied — let it silently fail, or add a copyFailed state if you want to surface it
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
        <p className="text-sm text-zinc-500">
          This order couldn&apos;t be found.
        </p>
        <Link
          href="/buyer/account/orders"
          className="mt-3 inline-block text-xs font-medium text-amber-600 hover:text-amber-700"
        >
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
  const hasLocation =
  hasRider &&
  // rider?.isLocationEnabled &&
  rider?.currentLatitude != null &&
  rider?.currentLongitude != null;
  const isRiderActive = [
    "RIDER_ASSIGNED",
    "PICKED_UP",
    "PREPARING",
    "READY",
    "OUT_FOR_DELIVERY",
  ].includes(order.status);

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
              // eslint-disable-next-line @next/next/no-img-element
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
                {order.vendorProfile?.businessName ?? "Restaurant"}
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                #{order.orderNumber?.slice(-6).toUpperCase()} ·{" "}
                {format(new Date(order.createdAt), "MMM d, yyyy")}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <div className="flex items-center gap-2">
              <span
                className={`inline-block w-1.5 h-1.5 rounded-full ${meta.dot} shrink-0`}
              />
              <span className="text-xs font-medium text-zinc-500">
                {meta.label}
              </span>
            </div>
            {order.paymentStatus && (
              <EscrowStatusBadge
                status={order.status === 'DELIVERED' ? 'RELEASED' : order.paymentStatus === 'SUCCESS' ? 'HELD' : order.paymentStatus}
                size="sm"
              />
            )}
          </div>
        </div>
      </div>

      {/* 2-Minute Grace Period Auto-Refund Timer */}
      <div className="mt-4">
        <OrderCancellationTimer
          orderId={order.id}
          orderNumber={order.orderNumber}
          createdAt={order.createdAt}
          orderStatus={order.status}
          paymentStatus={order.paymentStatus}
          onCancelled={() => refetchOrder()}
        />
      </div>

      {/* Cancellation reason */}
      {(order.status === "CANCELLED" || order.status === "REJECTED") &&
        order.cancellationReason && (
          <div className="bg-red-50 border border-red-200 px-4 py-3 mt-4">
            <p className="text-xs font-medium text-red-700">
              {order.cancellationReason}
            </p>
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
            Share this code with your rider when they arrive. They&apos;ll enter
            it to confirm the delivery is complete. Don&apos;t share it before
            the rider is at your door.
          </p>
        </div>
      )}

      {order.riderProfileId && !deliveryOtp && (
        <div className="bg-zinc-50 border border-zinc-200 px-5 py-4 mt-4">
          <p className="text-sm text-zinc-500">
            Your rider will generate a delivery code once they&apos;ve picked up
            your order.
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
                      // eslint-disable-next-line @next/next/no-img-element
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
                      : rider.vehiclePlate || rider.vehicleModel || "—"}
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
            <div
              key={item.id}
              className="flex items-center justify-between px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-zinc-800 truncate">
                  <span className="text-zinc-400">×{item.quantity}</span>{" "}
                  {item.menuItemName}
                  {item.variantName && (
                    <span className="text-zinc-400"> · {item.variantName}</span>
                  )}
                </p>
                {item.notes && (
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {item.notes}
                  </p>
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
            <p className="text-sm font-medium text-zinc-800">
              {order.deliveryAddress.label}
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">
              {order.deliveryAddress.addressLine1}
              {order.deliveryAddress.addressLine2
                ? `, ${order.deliveryAddress.addressLine2}`
                : ""}
              , {order.deliveryAddress.city}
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
            <span className="tabular-nums">
              {formatPrice(order.subtotal)} XAF
            </span>
          </div>
          <div className="flex items-center justify-between text-sm text-zinc-600">
            <span>Delivery fee</span>
            <span className="tabular-nums">
              {formatPrice(order.deliveryFee)} XAF
            </span>
          </div>
          <div className="flex items-center justify-between text-sm text-zinc-600">
            <span>Service fee</span>
            <span className="tabular-nums">
              {formatPrice(order.serviceFee)} XAF
            </span>
          </div>
          {Number(order.discount) > 0 && (
            <div className="flex items-center justify-between text-sm text-emerald-600">
              <span>Discount</span>
              <span className="tabular-nums">
                -{formatPrice(order.discount)} XAF
              </span>
            </div>
          )}
          <div className="flex items-center justify-between text-sm font-semibold text-zinc-900 pt-2 border-t border-zinc-100">
            <span>Total</span>
            <span className="tabular-nums">{formatPrice(order.total)} XAF</span>
          </div>
        </div>
      </section>

      {/* Early Delivery Confirmation Banner (Escrow Release) */}
      {order.status === 'DELIVERED' && (
        <section className="mt-6 bg-emerald-50/70 border border-emerald-200 p-4 rounded-[2px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-950">
              Delivery Complete · Confirm Receipt
            </h3>
            <p className="text-xs text-emerald-800/90 mt-0.5">
              Confirm your meal was received hot and fresh to release the held escrow funds to the restaurant and delivery rider.
            </p>
          </div>
          <button
            onClick={() => setShowConfirmDelivery(true)}
            className="shrink-0 px-4 py-2 text-xs font-bold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-700 text-white rounded-[2px] transition-colors shadow-xs"
          >
            Confirm Food Received
          </button>
        </section>
      )}

{/* Action buttons */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Retry Payment Button (if payment is failed or pending and not COD) */}
        {(order.paymentStatus === 'FAILED' || (order.paymentStatus === 'PENDING' && order.status !== 'CANCELLED')) && (
          <button
            onClick={() => setShowRetryModal(true)}
            className="w-full flex items-center justify-center gap-2 py-3 text-xs font-bold uppercase tracking-wider bg-amber-500 hover:bg-amber-600 text-neutral-950 rounded-[2px] transition-colors"
          >
            <RotateCcw size={14} />
            Retry Payment
          </button>
        )}

        {/* View Receipt Button */}
        <button
          onClick={() => setShowReceipt(true)}
          className="w-full flex items-center justify-center gap-2 py-3 text-xs font-semibold uppercase tracking-wider border border-zinc-200/70 bg-white text-zinc-800 hover:border-zinc-300 transition-colors rounded-[2px]"
        >
          <Receipt size={14} className="text-amber-600" />
          View Payment Receipt
        </button>

        {/* Reorder Button */}
        <button
          onClick={() => reorder(order.id)}
          disabled={isReordering}
          className="w-full flex items-center justify-center gap-2 py-3 text-xs font-semibold uppercase tracking-wider border border-zinc-200/70 bg-white text-zinc-700 hover:border-zinc-300 transition-colors disabled:opacity-40 rounded-[2px]"
        >
          <RotateCcw size={14} />
          {isReordering ? "Adding to cart…" : "Reorder"}
        </button>
      </div>

      {/* Payment Receipt Drawer/Modal */}
      <DigitalReceiptDrawer
        open={showReceipt}
        orderId={order.id}
        orderNumber={order.orderNumber}
        onClose={() => setShowReceipt(false)}
      />

      {/* Confirm Delivery Modal (Escrow Release) */}
      <ConfirmDeliveryModal
        open={showConfirmDelivery}
        orderId={order.id}
        orderNumber={order.orderNumber}
        onSuccess={() => refetchOrder()}
        onClose={() => setShowConfirmDelivery(false)}
      />

      {/* Retry USSD Push Modal */}
      {showRetryModal && (
        <UssdPushModal
          open={showRetryModal}
          orderId={order.id}
          orderNumber={order.orderNumber}
          amount={Number(order.total)}
          phone={order.deliveryAddress?.phone || ''}
          onSuccess={() => {
            setShowRetryModal(false);
            refetchOrder();
          }}
          onClose={() => setShowRetryModal(false)}
        />
      )}

      {/* Location modal */}
      {hasLocation && (
        <LocationModal
          open={showLocation}
          onClose={() => setShowLocation(false)}
          lat={rider!.currentLatitude!}
          lng={rider!.currentLongitude!}
          pickupLat={delivery?.pickupLatitude}
          pickupLng={delivery?.pickupLongitude}
          dropLat={delivery?.dropLatitude ?? order.deliveryAddress?.latitude}
          dropLng={delivery?.dropLongitude ?? order.deliveryAddress?.longitude}
          label={riderName(rider)}
        />
      )}
    </div>
  );
}
