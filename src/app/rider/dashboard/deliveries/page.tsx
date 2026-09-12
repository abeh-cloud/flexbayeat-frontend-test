// src/app/rider/dashboard/deliveries/page.tsx
'use client';
import React, { useState, useRef } from 'react';
import {
  Store,
  PowerOff,
  Check,
  X,
  Camera,
  Navigation2,
  AlertCircle,
  Bike,
  Flag,
  Phone,
  User,
  Package,
} from 'lucide-react';
import {
  useAvailableDeliveriesQuery,
  useAssignedDeliveriesQuery,
} from '@/features/Rider/hooks/useRiderDeliveriesQuery';
import { useRiderProfileQuery } from '@/features/Rider/hooks/useRiderProfileQuery';
import { useRiderMutation } from '@/features/Rider/hooks/useRiderMutation';
import { useRiderLocation } from '@/features/Rider/hooks/useRiderLocation';
import { AvailabilityToggleModal } from '@/features/Rider/components/AvailabilityToggleModal';
import { PickupModal } from '@/features/Rider/components/PickupModal';
import {
  formatXAF,
  deliveryEarnings,
  deliveryVendorName,
  deliveryDestAddr,
} from '@/features/Rider/utils/format';
import type { DeliveryTask, DeliveryStatus } from '@/features/Rider/types';
import {
  RiderBreadcrumbs,
  RiderPageHeader,
  RiderBadge,
  RiderBtn,
  RiderBottomSheet,
  RiderCardSkeleton,
} from '@/features/Rider/components/RiderUI';

// ── Constants ───────────────────────────────────────────────────────────────

const STATUS_LABELS: Record<DeliveryStatus, string> = {
  PENDING: 'Pending',
  ASSIGNED: 'Assigned',
  PICKED_UP: 'Picked up',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  FAILED: 'Failed',
  RETURNED: 'Returned',
};

/** Statuses that count as "active" — rider is mid-delivery. */
const ACTIVE_DELIVERY_STATUSES: DeliveryStatus[] = [
  'ASSIGNED',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
];

// ── Helpers ─────────────────────────────────────────────────────────────────

function deliveryBuyerName(delivery: DeliveryTask | null): string {
  const bp = delivery?.order?.buyerProfile ?? delivery?.buyerProfile;
  if (!bp?.user) return 'Buyer';
  const { firstName, lastName } = bp.user;
  return [firstName, lastName].filter(Boolean).join(' ') || 'Buyer';
}

function deliveryDistance(delivery: DeliveryTask | null): string {
  const d = delivery?.distanceKm;
  if (!d) return '—';
  const km = parseFloat(d);
  return isNaN(km) ? d : `${km.toFixed(1)} km`;
}

function deliveryPickupAddr(delivery: DeliveryTask | null): string {
  const vp = delivery?.order?.vendorProfile ?? delivery?.vendorProfile ?? delivery?.vendor;
  if (!vp) return '—';
  const parts = [vp.addressLine1, vp.city].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : '—';
}

function deliveryPickupPhone(delivery: DeliveryTask | null): string | null {
  return delivery?.order?.vendorProfile?.phone ?? delivery?.vendorProfile?.phone ?? null;
}

function deliveryBuyerPhone(delivery: DeliveryTask | null): string | null {
  return delivery?.order?.buyerProfile?.user?.phone ?? null;
}

// ── Main page ───────────────────────────────────────────────────────────────

export default function DeliveriesPage() {
  const { riderProfile } = useRiderProfileQuery();
  const { toggleAvailability, isTogglingAvailability } = useRiderMutation();
  const [showInactiveModal, setShowInactiveModal] = useState(false);

  const isInactive = riderProfile?.status !== 'ACTIVE';
  const disabled = isInactive;

  return (
    <div>
      <RiderBreadcrumbs
        crumbs={[
          { label: 'Dashboard', href: '/rider/dashboard' },
          { label: 'Deliveries' },
        ]}
      />
      <RiderPageHeader title="Deliveries" />

      {/* Inactive banner */}
      {isInactive && (
        <div className="bg-zinc-100 border border-zinc-200 px-4 py-2.5 mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <PowerOff size={13} className="text-zinc-500 shrink-0" />
            <p className="text-xs text-zinc-600">
              You are inactive. Go active to accept delivery tasks.
            </p>
          </div>
          <button
            onClick={() => setShowInactiveModal(true)}
            className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 whitespace-nowrap shrink-0"
          >
            Go Active
          </button>
        </div>
      )}

      <div className="space-y-5">
        <ActiveSection disabled={disabled} />
      </div>

      {/* Inactive rider modal */}
      <AvailabilityToggleModal
        open={showInactiveModal}
        onClose={() => setShowInactiveModal(false)}
        onConfirm={() => {
          toggleAvailability();
          setShowInactiveModal(false);
        }}
        currentStatus={riderProfile?.status ?? 'INACTIVE'}
        isPending={isTogglingAvailability}
      />
    </div>
  );
}

// ── Active section ──────────────────────────────────────────────────────────

function ActiveSection({ disabled }: { disabled: boolean }) {
  const { data: assignedDeliveries, isLoading, isError, refetch } =
    useAssignedDeliveriesQuery();
  const { data: availableDeliveries } = useAvailableDeliveriesQuery();
  const { confirmPickupAsync, isConfirmingPickup } = useRiderMutation();
  const { lastPosition } = useRiderLocation();

  const [pickupModal, setPickupModal] = useState<DeliveryTask | null>(null);
  const [deliverySheet, setDeliverySheet] = useState<DeliveryTask | null>(null);

  // Find the active delivery (if any)
  const activeDelivery = (assignedDeliveries ?? []).find(
    (d) => d.status && ACTIVE_DELIVERY_STATUSES.includes(d.status),
  );

  const hasActive = activeDelivery != null;

  const handlePickupConfirm = (data: { note?: string; photo?: File }) => {
    if (!pickupModal?.id) return;
    confirmPickupAsync({
      id: pickupModal.id,
      payload: { note: data.note, photo: data.photo },
    });
    setPickupModal(null);
  };

  // Loading
  if (isLoading) {
    return (
      <div className="space-y-2.5">
        <RiderCardSkeleton />
        <RiderCardSkeleton />
      </div>
    );
  }

  // Error
  if (isError) {
    return (
      <div className="bg-white border border-zinc-200/70 px-6 py-10 text-center">
        <AlertCircle size={24} className="mx-auto text-zinc-400" />
        <p className="text-sm font-medium text-zinc-700 mt-3">
          Could not load deliveries
        </p>
        <RiderBtn
          variant="secondary"
          size="sm"
          onClick={() => refetch()}
          className="mt-3"
        >
          Try again
        </RiderBtn>
      </div>
    );
  }

  return (
    <>
      {/* Active delivery hero card */}
      {activeDelivery && (
        <ActiveHeroCard
          delivery={activeDelivery}
          onOpenPickup={() => {
            setPickupModal(activeDelivery);
          }}
          onOpenDelivery={() => {
            setDeliverySheet(activeDelivery);
          }}
        />
      )}

      {/* Available deliveries (only when no active delivery) */}
      {!hasActive && (
        <AvailableList
          deliveries={availableDeliveries ?? []}
          disabled={disabled}
        />
      )}

      {/* Inactive/blocked banner when active and available exist */}
      {hasActive && (availableDeliveries ?? []).length > 0 && (
        <div className="bg-zinc-50 border border-zinc-200 px-3 py-2 flex items-center gap-2">
          <Bike size={13} className="text-zinc-400 shrink-0" />
          <p className="text-xs text-zinc-500">
            Complete your active delivery to accept new tasks.
          </p>
        </div>
      )}

      {/* Pickup modal */}
      <PickupModal
        open={!!pickupModal}
        delivery={pickupModal}
        onConfirm={handlePickupConfirm}
        isPending={isConfirmingPickup}
        onClose={() => setPickupModal(null)}
      />

      {/* Delivery confirmation bottom sheet */}
      {deliverySheet && (
        <DeliveryConfirmSheet
          delivery={deliverySheet}
          onClose={() => setDeliverySheet(null)}
          lastPosition={lastPosition}
        />
      )}
    </>
  );
}

// ── Active delivery hero card ───────────────────────────────────────────────

function ActiveHeroCard({
  delivery,
  onOpenPickup,
  onOpenDelivery,
}: {
  delivery: DeliveryTask;
  onOpenPickup: () => void;
  onOpenDelivery: () => void;
}) {
  const { reportIssueAsync, isReportingIssue } =
    useRiderMutation();
  const [issueModal, setIssueModal] = useState(false);
  const [issueText, setIssueText] = useState('');

  const isPickupStage = delivery.status === 'ASSIGNED';
  const isDeliveryStage =
    delivery.status === 'PICKED_UP' || delivery.status === 'OUT_FOR_DELIVERY';
  const isDelivered = delivery.status === 'DELIVERED';

  const vendorName = deliveryVendorName(delivery);
  const destAddr = deliveryDestAddr(delivery);
  const pickupAddr = deliveryPickupAddr(delivery);
  const earnings = deliveryEarnings(delivery);
  const distance = deliveryDistance(delivery);
  const buyerName = deliveryBuyerName(delivery);
  const vendorPhone = deliveryPickupPhone(delivery);
  const buyerPhone = deliveryBuyerPhone(delivery);

  const orderRef = (
    delivery.order?.orderNumber ??
    delivery.orderNumber ??
    delivery.orderId ??
    ''
  )
    .slice(-8)
    .toUpperCase() || '—';

  const items = delivery.order?.orderItems ?? delivery.orderItems ?? [];

  return (
    <div className="bg-white border border-zinc-200/70">
      {/* Header row — order ref + status + payout */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between border-b border-zinc-100">
        <div className="flex items-center gap-2.5">
          <p className="text-xs font-medium text-zinc-500">
            #{orderRef}
          </p>
          <RiderBadge
            variant={
              isPickupStage
                ? 'warning'
                : isDeliveryStage
                ? 'info'
                : isDelivered
                ? 'success'
                : 'default'
            }
          >
            {STATUS_LABELS[delivery.status!] ?? delivery.status}
          </RiderBadge>
        </div>
        <p className="text-sm font-semibold text-emerald-600 tabular-nums">
          +{formatXAF(earnings)}
        </p>
      </div>

      <div className="p-4 space-y-4">
        {/* Pickup stage info */}
        {isPickupStage && (
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 bg-amber-50 rounded-[3px] flex items-center justify-center shrink-0">
              <Store size={14} className="text-amber-500" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-zinc-800">{vendorName}</p>
              <p className="text-xs text-zinc-500 mt-0.5">{pickupAddr}</p>
              <div className="flex items-center gap-2.5 mt-1.5 text-xs text-zinc-400">
                {distance !== '—' && <span>{distance}</span>}
                <span>{items.length} item{items.length !== 1 ? 's' : ''}</span>
              </div>
              {vendorPhone && (
                <a
                  href={`tel:${vendorPhone}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700 mt-1.5"
                >
                  <Phone size={10} />
                  {vendorPhone}
                </a>
              )}
            </div>
          </div>
        )}

        {/* Delivery stage info */}
        {isDeliveryStage && (
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 bg-emerald-50 rounded-[3px] flex items-center justify-center shrink-0">
              <User size={14} className="text-emerald-500" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-zinc-800">{buyerName}</p>
              <p className="text-xs text-zinc-500 mt-0.5">{destAddr}</p>
              <div className="flex items-center gap-2.5 mt-1.5 text-xs text-zinc-400">
                {distance !== '—' && <span>{distance}</span>}
              </div>
              {buyerPhone && (
                <a
                  href={`tel:${buyerPhone}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700 mt-1.5"
                >
                  <Phone size={10} />
                  {buyerPhone}
                </a>
              )}
            </div>
          </div>
        )}

        {/* Items summary */}
        {items.length > 0 && (
          <div className="border-t border-zinc-100 pt-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
              Items
            </p>
            <div className="space-y-1">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-zinc-700 truncate">
                    {item.quantity && (
                      <span className="text-zinc-400 mr-1">×{item.quantity}</span>
                    )}
                    {item.menuItemName ?? 'Item'}
                  </span>
                  {item.totalPrice && (
                    <span className="text-zinc-500 font-medium tabular-nums shrink-0 ml-2">
                      {formatXAF(item.totalPrice)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Special instructions */}
        {(delivery.order?.specialInstructions ?? delivery.specialInstructions) && (
          <div className="bg-zinc-50 border border-zinc-100 rounded-[3px] px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-0.5">
              Note
            </p>
            <p className="text-sm text-zinc-700">
              {delivery.order?.specialInstructions ?? delivery.specialInstructions}
            </p>
          </div>
        )}

        {/* Actions */}
        {!isDelivered && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1 border-t border-zinc-100">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2">
              {isPickupStage && (
                <RiderBtn
                  variant="primary"
                  icon={Navigation2}
                  onClick={onOpenPickup}
                >
                  Confirm pickup
                </RiderBtn>
              )}
              {isDeliveryStage && (
                <RiderBtn
                  variant="success"
                  icon={Check}
                  onClick={onOpenDelivery}
                >
                  Confirm delivery
                </RiderBtn>
              )}
              <RiderBtn
                variant="ghost"
                icon={Flag}
                onClick={() => setIssueModal(true)}
              >
                Report
              </RiderBtn>
            </div>
            <p className="text-xs font-semibold text-emerald-600 tabular-nums sm:text-right">
              +{formatXAF(earnings)}
            </p>
          </div>
        )}

        {/* Delivered state */}
        {isDelivered && (
          <div className="flex items-center gap-2 text-emerald-600 text-sm font-medium border-t border-zinc-100 pt-3">
            <Check size={14} />
            <span>Delivered &middot; +{formatXAF(earnings)}</span>
          </div>
        )}
      </div>

      {/* Issue modal */}
      <RiderBottomSheet
        open={issueModal}
        onClose={() => setIssueModal(false)}
        title="Report Issue"
      >
        <div className="space-y-3">
          <p className="text-xs text-zinc-600">
            Describe the issue with this delivery
          </p>
          <textarea
            value={issueText}
            onChange={(e) => setIssueText(e.target.value)}
            placeholder="Wrong address, missing items, etc."
            rows={3}
            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-[3px] focus:outline-none focus:border-amber-500 transition-colors resize-none text-zinc-800 placeholder:text-zinc-400"
          />
          <div className="flex items-center gap-2">
            <RiderBtn
              variant="danger"
              className="flex-1 justify-center"
              icon={Flag}
              disabled={!issueText.trim()}
              loading={isReportingIssue}
              onClick={() => {
                if (!delivery.id || !issueText.trim()) return;
                reportIssueAsync({
                  id: delivery.id,
                  payload: {
                    issueType: 'OTHER',
                    description: issueText.trim(),
                  },
                });
                setIssueText('');
                setIssueModal(false);
              }}
            >
              Submit report
            </RiderBtn>
            <RiderBtn
              variant="ghost"
              onClick={() => setIssueModal(false)}
            >
              Cancel
            </RiderBtn>
          </div>
        </div>
      </RiderBottomSheet>
    </div>
  );
}

// ── Available deliveries list ───────────────────────────────────────────────

function AvailableList({
  deliveries,
  disabled,
}: {
  deliveries: DeliveryTask[];
  disabled?: boolean;
}) {
  const { acceptDelivery, declineDelivery, isAcceptingDelivery } =
    useRiderMutation();

  if (deliveries.length === 0) {
    return (
      <div className="bg-white border border-zinc-200/70 px-6 py-12 text-center">
        <Package size={26} className="mx-auto text-zinc-300" />
        <p className="text-sm font-medium text-zinc-700 mt-3">
          No available deliveries
        </p>
        <p className="text-xs text-zinc-500 mt-1">
          New tasks appear here as orders come in
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-[11px] font-medium text-zinc-500 mb-2.5">
        {deliveries.length} task{deliveries.length !== 1 ? 's' : ''} nearby
      </p>
      <div className="space-y-2">
        {deliveries.map((del) => {
          const vendorName = deliveryVendorName(del);
          const earnings = deliveryEarnings(del);
          const destAddr = deliveryDestAddr(del);
          const distance = deliveryDistance(del);

          return (
            <div
              key={del.id}
              className={`bg-white border transition-colors px-4 py-3 ${
                disabled
                  ? 'border-zinc-200/50 opacity-60'
                  : 'border-zinc-200/70 hover:border-zinc-300'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-amber-50 rounded-[3px] flex items-center justify-center shrink-0">
                      <Store size={13} className="text-amber-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-800 truncate leading-snug">
                        {vendorName}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
                        {destAddr}
                      </p>
                      {distance !== '—' && (
                        <p className="text-[11px] text-zinc-400 mt-0.5 tabular-nums">
                          {distance}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-emerald-600 tabular-nums">
                    {formatXAF(earnings)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <RiderBtn
                    variant="primary"
                    size="sm"
                    icon={Check}
                    onClick={() => acceptDelivery({ deliveryId: del.id! })}
                    loading={isAcceptingDelivery}
                    disabled={disabled}
                  >
                    Accept
                  </RiderBtn>
                  <RiderBtn
                    variant="ghost"
                    size="sm"
                    icon={X}
                    onClick={() =>
                      declineDelivery({
                        id: del.id!,
                        payload: {
                          deliveryId: del.id!,
                          reason: 'Not available',
                        },
                      })
                    }
                    disabled={disabled}
                  >
                    Pass
                  </RiderBtn>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Delivery confirmation sheet ─────────────────────────────────────────────

function DeliveryConfirmSheet({
  delivery,
  onClose,
  lastPosition,
}: {
  delivery: DeliveryTask;
  onClose: () => void;
  lastPosition: { latitude: number; longitude: number } | null;
}) {
  const { confirmDeliveryAsync, isConfirmingDelivery } = useRiderMutation();
  const [otp, setOtp] = useState('');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhoto(file);
    const reader = new FileReader();
    reader.onloadend = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setPhoto(null);
    setPhotoPreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleConfirm = async () => {
    if (!delivery.id) return;
    await confirmDeliveryAsync({
      id: delivery.id,
      payload: {
        otp,
        note: note.trim() || undefined,
        photo: photo ?? undefined,
        latitude: lastPosition?.latitude,
        longitude: lastPosition?.longitude,
      },
    });
    onClose();
  };

  const gpsOk = lastPosition != null;
  const buyerName = deliveryBuyerName(delivery);
  const destAddr = deliveryDestAddr(delivery);

  return (
    <RiderBottomSheet open onClose={onClose} title="Complete Delivery">
      <div className="space-y-4">
        {/* Buyer info summary */}
        <div className="bg-emerald-50 border border-emerald-100 rounded-[3px] p-3">
          <div className="flex items-center gap-2">
            <User size={14} className="text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-zinc-800">{buyerName}</p>
              <p className="text-xs text-zinc-500">{destAddr}</p>
            </div>
          </div>
        </div>

        {/* OTP */}
        <div>
          <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">
            Delivery Code (OTP)
          </label>
          <p className="text-xs text-zinc-400 mb-2">
            Ask the customer for the 6-digit code from their order.
          </p>
          <input
            type="text"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            className="w-full px-3 py-2.5 text-sm border border-zinc-200 rounded-[3px] focus:outline-none focus:border-emerald-500 transition-colors text-center text-lg font-bold tracking-widest text-zinc-800 placeholder:text-zinc-300"
            maxLength={6}
            autoFocus
            inputMode="numeric"
          />
        </div>

        {/* Note */}
        <div>
          <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">
            Note (optional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Delivery completed successfully"
            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-[3px] focus:outline-none focus:border-emerald-500 transition-colors text-zinc-800 placeholder:text-zinc-400"
          />
        </div>

        {/* Photo */}
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
            Photo (optional)
          </p>
          {photoPreview ? (
            <div className="relative inline-block w-full">
              <img
                src={photoPreview}
                alt="Delivery preview"
                className="h-28 w-full object-cover rounded-[3px] border border-zinc-200"
              />
              <button
                onClick={removePhoto}
                className="absolute top-1.5 right-1.5 p-1 bg-black/50 rounded-full text-white hover:bg-black/70 transition-colors"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileRef.current?.click()}
              className="w-full h-16 border-2 border-dashed border-zinc-200 rounded-[3px] flex items-center justify-center gap-1.5 hover:border-zinc-300 hover:bg-zinc-50 transition-colors"
            >
              <Camera size={14} className="text-zinc-300" />
              <span className="text-[11px] font-medium text-zinc-400">
                Add photo
              </span>
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* GPS indicator */}
        <div className="flex items-center gap-2">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              gpsOk ? 'bg-emerald-400' : 'bg-zinc-200'
            }`}
          />
          <span className="text-[11px] font-medium text-zinc-500">
            {gpsOk
              ? `GPS locked (${lastPosition!.latitude.toFixed(4)}, ${lastPosition!.longitude.toFixed(4)})`
              : 'GPS unavailable — position will not be sent'}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <RiderBtn
            variant="success"
            icon={Check}
            onClick={handleConfirm}
            loading={isConfirmingDelivery}
            disabled={otp.length < 4 || isConfirmingDelivery}
            className="flex-1 justify-center"
          >
            Confirm Delivery
          </RiderBtn>
          <RiderBtn
            variant="ghost"
            onClick={onClose}
            disabled={isConfirmingDelivery}
          >
            Cancel
          </RiderBtn>
        </div>
      </div>
    </RiderBottomSheet>
  );
}