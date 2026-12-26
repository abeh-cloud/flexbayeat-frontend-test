// src/app/rider/dashboard/deliveries/page.tsx
'use client';
import React, { useState, useRef } from 'react';
import Image from 'next/image';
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
  MapPin,
  ExternalLink,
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
import {
  formatKm,
  getCustomerNavigationUrl,
  getDistanceMetersToRestaurant,
  getRestaurantNavigationUrl,
  PICKUP_GEOFENCE_METERS,
  resolveFreshRiderCoords,
  type GeoCoords,
} from '@/features/Rider/utils/navigation';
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

function deliveryPickupAddr(delivery: DeliveryTask | null): string {
  const vp = delivery?.order?.vendorProfile ?? delivery?.vendorProfile ?? delivery?.vendor;
  if (!vp) return '—';
  const parts = [vp.addressLine1 ?? vp.address, vp.city].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : '—';
}

function deliveryPickupPhone(delivery: DeliveryTask | null): string | null {
  return delivery?.order?.vendorProfile?.phone ?? delivery?.vendorProfile?.phone ?? null;
}

function deliveryBuyerPhone(delivery: DeliveryTask | null): string | null {
  return delivery?.order?.buyerProfile?.user?.phone ?? delivery?.buyerProfile?.user?.phone ?? null;
}

function DistanceMetricsPills({ delivery }: { delivery: DeliveryTask }) {
  const toRestaurant = formatKm(delivery.riderToRestaurantDistanceKm);
  const toCustomer = formatKm(
    delivery.restaurantToCustomerDistanceKm ??
      delivery.distanceKm ??
      delivery.estimatedDistanceKm,
  );
  const totalTrip = formatKm(delivery.totalTripDistanceKm);

  if (!toRestaurant && !toCustomer && !totalTrip) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 mt-2">
      {toRestaurant && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200/70 rounded-[3px] tabular-nums">
          To Restaurant: {toRestaurant}
        </span>
      )}
      {toCustomer && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-blue-50 text-blue-800 border border-blue-200/70 rounded-[3px] tabular-nums">
          Delivery: {toCustomer}
        </span>
      )}
      {totalTrip && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-zinc-100 text-zinc-700 border border-zinc-200 rounded-[3px] tabular-nums">
          Total Trip: {totalTrip}
        </span>
      )}
    </div>
  );
}

// ── Main page ───────────────────────────────────────────────────────────────

export default function DeliveriesPage() {
  const { riderProfile } = useRiderProfileQuery();
  const { toggleAvailability, isTogglingAvailability } = useRiderMutation();
  const [showInactiveModal, setShowInactiveModal] = useState(false);

  const isInactive = riderProfile?.status !== 'ACTIVE';
  const disabled = isInactive;

  const profileFallbackCoords: GeoCoords | null =
    riderProfile?.currentLatitude != null && riderProfile?.currentLongitude != null
      ? {
          latitude: riderProfile.currentLatitude,
          longitude: riderProfile.currentLongitude,
        }
      : null;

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
        <ActiveSection
          disabled={disabled}
          profileFallbackCoords={profileFallbackCoords}
        />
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

function ActiveSection({
  disabled,
  profileFallbackCoords,
}: {
  disabled: boolean;
  profileFallbackCoords: GeoCoords | null;
}) {
  const { data: assignedDeliveries, isLoading, isError, refetch } =
    useAssignedDeliveriesQuery();
  const { data: availableDeliveries } = useAvailableDeliveriesQuery();
  const { confirmPickupAsync, isConfirmingPickup } = useRiderMutation();
  const { lastPosition, refresh: refreshGps, isUpdating: isRefreshingGps } =
    useRiderLocation();

  const [pickupModal, setPickupModal] = useState<DeliveryTask | null>(null);
  const [pickupError, setPickupError] = useState<string | null>(null);
  const [deliverySheet, setDeliverySheet] = useState<DeliveryTask | null>(null);

  const effectivePosition: GeoCoords | null = lastPosition ?? profileFallbackCoords;

  const activeDeliveries = (assignedDeliveries ?? []).filter(
    (d) => d.status && ACTIVE_DELIVERY_STATUSES.includes(d.status),
  );

  const handlePickupConfirm = async (data: { note?: string; photo?: File }) => {
    if (!pickupModal?.id) return;
    setPickupError(null);
    const coords = await resolveFreshRiderCoords(effectivePosition);
    try {
      await confirmPickupAsync({
        id: pickupModal.id,
        payload: {
          note: data.note,
          photo: data.photo,
          latitude: coords?.latitude,
          longitude: coords?.longitude,
        },
      });
      setPickupModal(null);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not confirm pickup. Ensure you are within 50m of the restaurant.';
      setPickupError(msg);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-2.5">
        <RiderCardSkeleton />
        <RiderCardSkeleton />
      </div>
    );
  }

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
      {/* Active delivery hero cards (supports up to 3 multi-order deliveries) */}
      {activeDeliveries.map((delivery) => (
        <ActiveHeroCard
          key={delivery.id ?? delivery.orderId}
          delivery={delivery}
          riderPosition={effectivePosition}
          onOpenPickup={() => {
            setPickupError(null);
            setPickupModal(delivery);
          }}
          onOpenDelivery={() => {
            setDeliverySheet(delivery);
          }}
        />
      ))}

      {/* Available deliveries */}
      <AvailableList
        deliveries={availableDeliveries ?? []}
        disabled={disabled || activeDeliveries.length >= 3}
      />

      {activeDeliveries.length >= 3 && (availableDeliveries ?? []).length > 0 && (
        <div className="bg-zinc-50 border border-zinc-200 px-3 py-2 flex items-center gap-2">
          <Bike size={13} className="text-zinc-400 shrink-0" />
          <p className="text-xs text-zinc-500">
            Maximum of 3 active deliveries reached. Complete a delivery to accept more.
          </p>
        </div>
      )}

      {/* Pickup modal with 50m geofence validation */}
      <PickupModal
        open={!!pickupModal}
        delivery={pickupModal}
        riderPosition={effectivePosition}
        onRefreshGps={refreshGps}
        isRefreshingGps={isRefreshingGps}
        geofenceError={pickupError}
        onConfirm={handlePickupConfirm}
        isPending={isConfirmingPickup}
        onClose={() => {
          setPickupError(null);
          setPickupModal(null);
        }}
      />

      {/* Delivery confirmation bottom sheet */}
      {deliverySheet && (
        <DeliveryConfirmSheet
          delivery={deliverySheet}
          onClose={() => setDeliverySheet(null)}
          lastPosition={effectivePosition}
        />
      )}
    </>
  );
}

// ── Active delivery hero card ───────────────────────────────────────────────

function ActiveHeroCard({
  delivery,
  riderPosition,
  onOpenPickup,
  onOpenDelivery,
}: {
  delivery: DeliveryTask;
  riderPosition: GeoCoords | null;
  onOpenPickup: () => void;
  onOpenDelivery: () => void;
}) {
  const { reportIssueAsync, isReportingIssue, updateDeliveryStatus, isUpdatingDeliveryStatus } =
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
  const buyerName = deliveryBuyerName(delivery);
  const vendorPhone = deliveryPickupPhone(delivery);
  const buyerPhone = deliveryBuyerPhone(delivery);

  const restaurantNavUrl = getRestaurantNavigationUrl(delivery, riderPosition);
  const customerNavUrl = getCustomerNavigationUrl(delivery, riderPosition);
  const distanceMetersToRest = isPickupStage
    ? getDistanceMetersToRestaurant(delivery, riderPosition)
    : null;
  const roundedMeters =
    distanceMetersToRest != null ? Math.round(distanceMetersToRest) : null;

  const orderRef =
    (
      delivery.order?.orderNumber ??
      delivery.orderNumber ??
      delivery.orderId ??
      ''
    )
      .slice(-8)
      .toUpperCase() || '—';

  const items = delivery.order?.orderItems ?? delivery.orderItems ?? [];

  const handleOpenExternalMaps = (url: string | null) => {
    if (!url || typeof window === 'undefined') return;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="bg-white border border-zinc-200/70">
      {/* Header row — order ref + status + payout */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between border-b border-zinc-100">
        <div className="flex items-center gap-2.5">
          <p className="text-xs font-medium text-zinc-500">#{orderRef}</p>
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
          <div className="space-y-2.5">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 bg-amber-50 rounded-[3px] flex items-center justify-center shrink-0">
                <Store size={14} className="text-amber-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-zinc-800">{vendorName}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{pickupAddr}</p>
                <DistanceMetricsPills delivery={delivery} />
                <div className="flex items-center gap-3 mt-1.5 text-xs text-zinc-400">
                  <span>
                    {items.length} item{items.length !== 1 ? 's' : ''}
                  </span>
                  {vendorPhone && (
                    <a
                      href={`tel:${vendorPhone}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700"
                    >
                      <Phone size={10} />
                      {vendorPhone}
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Live 50m proximity hint */}
            {roundedMeters != null && (
              <div
                className={`px-3 py-2 rounded-[3px] border text-xs flex items-center justify-between gap-2 ${
                  roundedMeters <= PICKUP_GEOFENCE_METERS
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <MapPin size={12} className="shrink-0" />
                  {roundedMeters <= PICKUP_GEOFENCE_METERS
                    ? `At restaurant (${roundedMeters}m away) — ready to confirm pickup`
                    : `Move closer to the restaurant (${roundedMeters}m away — max ${PICKUP_GEOFENCE_METERS}m)`}
                </span>
              </div>
            )}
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
              <DistanceMetricsPills delivery={delivery} />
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
              {items.map((item, idx) => (
                <div
                  key={item.id ?? `${item.menuItemName ?? 'item'}-${idx}`}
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
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-zinc-100">
            <div className="flex flex-wrap items-center gap-2">
              {isPickupStage && (
                <>
                  {restaurantNavUrl && (
                    <RiderBtn
                      variant="secondary"
                      icon={ExternalLink}
                      onClick={() => handleOpenExternalMaps(restaurantNavUrl)}
                    >
                      Navigate to Restaurant
                    </RiderBtn>
                  )}
                  <RiderBtn
                    variant="primary"
                    icon={Navigation2}
                    onClick={onOpenPickup}
                  >
                    Confirm pickup
                  </RiderBtn>
                </>
              )}

              {isDeliveryStage && (
                <>
                  {customerNavUrl && (
                    <RiderBtn
                      variant="secondary"
                      icon={ExternalLink}
                      onClick={() => handleOpenExternalMaps(customerNavUrl)}
                    >
                      Navigate to Customer
                    </RiderBtn>
                  )}
                  {delivery.status === 'PICKED_UP' && delivery.id && (
                    <RiderBtn
                      variant="secondary"
                      icon={Bike}
                      loading={isUpdatingDeliveryStatus}
                      onClick={() =>
                        updateDeliveryStatus({
                          id: delivery.id!,
                          payload: {
                            status: 'OUT_FOR_DELIVERY',
                            latitude: riderPosition?.latitude,
                            longitude: riderPosition?.longitude,
                          },
                        })
                      }
                    >
                      Start trip
                    </RiderBtn>
                  )}
                  <RiderBtn
                    variant="success"
                    icon={Check}
                    onClick={onOpenDelivery}
                  >
                    Confirm delivery
                  </RiderBtn>
                </>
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
            <RiderBtn variant="ghost" onClick={() => setIssueModal(false)}>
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
          const restaurantNavUrl = getRestaurantNavigationUrl(del);

          return (
            <div
              key={del.id ?? del.orderId}
              className={`bg-white border transition-colors px-4 py-3 ${
                disabled
                  ? 'border-zinc-200/50 opacity-60'
                  : 'border-zinc-200/70 hover:border-zinc-300'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 bg-amber-50 rounded-[3px] flex items-center justify-center shrink-0 mt-0.5">
                      <Store size={13} className="text-amber-500" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-zinc-800 truncate leading-snug">
                          {vendorName}
                        </p>
                        <p className="text-sm font-semibold text-emerald-600 tabular-nums shrink-0 sm:hidden">
                          {formatXAF(earnings)}
                        </p>
                      </div>
                      <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
                        Deliver to: {destAddr}
                      </p>
                      <DistanceMetricsPills delivery={del} />
                    </div>
                  </div>
                </div>
                <div className="hidden sm:block text-right shrink-0">
                  <p className="text-sm font-semibold text-emerald-600 tabular-nums">
                    {formatXAF(earnings)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {restaurantNavUrl && (
                    <a
                      href={restaurantNavUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 text-xs font-medium text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-[3px] hover:bg-zinc-100 inline-flex items-center gap-1"
                    >
                      <MapPin size={12} />
                      Preview
                    </a>
                  )}
                  <RiderBtn
                    variant="primary"
                    size="sm"
                    icon={Check}
                    onClick={() => del.id && acceptDelivery({ deliveryId: del.id })}
                    loading={isAcceptingDelivery}
                    disabled={disabled || !del.id}
                  >
                    Accept
                  </RiderBtn>
                  <RiderBtn
                    variant="ghost"
                    size="sm"
                    icon={X}
                    onClick={() =>
                      del.id &&
                      declineDelivery({
                        id: del.id,
                        payload: {
                          deliveryId: del.id,
                          reason: 'Not available',
                        },
                      })
                    }
                    disabled={disabled || !del.id}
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
  lastPosition: GeoCoords | null;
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
    const coords = await resolveFreshRiderCoords(lastPosition);
    await confirmDeliveryAsync({
      id: delivery.id,
      payload: {
        otp,
        note: note.trim() || undefined,
        photo: photo ?? undefined,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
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
            <div className="relative h-28 w-full overflow-hidden rounded-[3px] border border-zinc-200">
              <Image
                src={photoPreview}
                alt="Delivery preview"
                fill
                unoptimized
                className="object-cover"
              />
              <button
                type="button"
                onClick={removePhoto}
                className="absolute top-1.5 right-1.5 p-1 bg-black/50 rounded-full text-white hover:bg-black/70 transition-colors"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <button
              type="button"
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
              ? `GPS locked (${lastPosition.latitude.toFixed(4)}, ${lastPosition.longitude.toFixed(4)})`
              : 'GPS will be requested upon confirmation'}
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
