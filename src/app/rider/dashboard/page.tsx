// src/app/rider/dashboard/page.tsx
'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Bike,
  Wallet,
  Store,
  Star,
  TrendingUp,
  Package,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import { useAssignedDeliveriesQuery } from '@/features/Rider/hooks/useRiderDeliveriesQuery';
import { useRiderProfileQuery } from '@/features/Rider/hooks/useRiderProfileQuery';
import { useRiderWalletQuery } from '@/features/Rider/hooks/useRiderEarningsQuery';
import { useDemandHeatmapQuery } from '@/features/Rider/hooks/useDemandHeatmapQuery';
import { useRiderSocket } from '@/features/Rider/hooks/useRiderSocket';
import {
  formatXAF,
  deliveryEarnings,
  deliveryVendorName,
  deliveryDestAddr,
} from '@/features/Rider/utils/format';
import {
  formatKm,
  getCustomerNavigationUrl,
  getRestaurantNavigationUrl,
} from '@/features/Rider/utils/navigation';
import {
  RiderBreadcrumbs,
  RiderBadge,
  RiderBtn,
  RiderSlideOver,
  RiderCardSkeleton,
  RiderSkeleton,
} from '@/features/Rider/components/RiderUI';
import type { DeliveryTask } from '@/features/Rider/types';

const DemandHeatmap = dynamic(
  () => import('@/features/Rider/components/DemandHeatmap').then((m) => m.DemandHeatmap),
  {
    ssr: false,
    loading: () => (
      <div className="bg-white border border-zinc-200/70 h-[280px] flex items-center justify-center">
        <div className="text-center">
          <div className="w-4 h-4 border-2 border-zinc-300 border-t-zinc-600 rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs text-zinc-400">Loading map…</p>
        </div>
      </div>
    ),
  },
);

const STATUS_META: Record<
  string,
  { label: string; variant: 'warning' | 'info' | 'success' | 'default' }
> = {
  ASSIGNED: { label: 'Pickup pending', variant: 'warning' },
  PICKED_UP: { label: 'Out for delivery', variant: 'info' },
  OUT_FOR_DELIVERY: { label: 'Out for delivery', variant: 'info' },
  DELIVERED: { label: 'Delivered', variant: 'success' },
};

function statusMeta(status: string | undefined) {
  return (
    STATUS_META[status ?? ''] ?? {
      label: status?.replace(/_/g, ' ').toLowerCase() ?? '—',
      variant: 'default' as const,
    }
  );
}

export default function RiderDashboardPage() {
  useRiderSocket();
  const { riderProfile, isLoadingRiderProfile } = useRiderProfileQuery();
  const { data: wallet } = useRiderWalletQuery();
  const { data: assignedDeliveries, isLoading: loadingAssigned } =
    useAssignedDeliveriesQuery();

  const [selectedDelivery, setSelectedDelivery] = useState<DeliveryTask | null>(null);

  const hasGps =
    riderProfile?.currentLatitude != null && riderProfile?.currentLongitude != null;
  const isActive = riderProfile?.status === 'ACTIVE';

  const { data: heatmapData, isLoading: loadingHeatmap, isError: heatmapError } =
    useDemandHeatmapQuery({
      latitude: riderProfile?.currentLatitude,
      longitude: riderProfile?.currentLongitude,
      radiusKm: 20,
      enabled: isActive && hasGps,
    });

  const activeDeliveries =
    assignedDeliveries?.filter(
      (d) => d.status !== 'DELIVERED' && d.status !== 'FAILED' && d.status !== 'RETURNED',
    ) ?? [];

  const firstName = riderProfile?.user?.firstName || 'Rider';

  const walletBalance =
    wallet?.balance != null
      ? formatXAF(wallet.balance)
      : riderProfile?.wallet?.balance
        ? formatXAF(riderProfile.wallet.balance)
        : '—';

  const rating = riderProfile?.averageRating
    ? parseFloat(riderProfile.averageRating).toFixed(1)
    : '—';
  const reviewCount = riderProfile?.totalReviews ?? 0;
  const totalDeliveries =
    riderProfile?.deliveries?.length ?? riderProfile?.totalDeliveries ?? 0;
  const completionRate = riderProfile?.completionRate
    ? `${parseFloat(riderProfile.completionRate).toFixed(0)}%`
    : '—';

  const isLoading = isLoadingRiderProfile || loadingAssigned;

  return (
    <div>
      <RiderBreadcrumbs crumbs={[{ label: 'Dashboard' }]} />

      <div className="flex items-start justify-between mb-6">
        <div className="text-base font-semibold text-zinc-900">Hi {firstName}!</div>
      </div>

      {/* Stats grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-7">
          <RiderSkeleton className="h-24" />
          <RiderSkeleton className="h-24" />
          <RiderSkeleton className="h-24" />
          <RiderSkeleton className="h-24" />
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-7">
          <StatTile
            label="Active"
            value={String(activeDeliveries.length)}
            icon={Package}
            iconBg="bg-amber-50"
            iconColor="text-amber-500"
          />
          <StatTile
            label="Wallet"
            value={walletBalance}
            icon={Wallet}
            iconBg="bg-emerald-50"
            iconColor="text-emerald-500"
          />
          <StatTile
            label="Rating"
            value={`${rating} ★`}
            subtitle={
              reviewCount > 0
                ? `${reviewCount} review${reviewCount !== 1 ? 's' : ''}`
                : undefined
            }
            icon={Star}
            iconBg="bg-blue-50"
            iconColor="text-blue-500"
          />
          <StatTile
            label="Deliveries"
            value={String(totalDeliveries)}
            subtitle={completionRate !== '—' ? `${completionRate} completion` : undefined}
            icon={TrendingUp}
            iconBg="bg-purple-50"
            iconColor="text-purple-500"
          />
        </div>
      )}

      {/* Quick actions */}
      <div className="flex flex-wrap items-center gap-2 mb-7">
        <Link href="/rider/dashboard/deliveries">
          <RiderBtn variant="primary" icon={Store}>
            Find deliveries
          </RiderBtn>
        </Link>
        {activeDeliveries.length > 0 && (
          <Link href="/rider/dashboard/deliveries">
            <RiderBtn variant="secondary" icon={Bike}>
              My active ({activeDeliveries.length})
            </RiderBtn>
          </Link>
        )}
        <Link href="/rider/dashboard/earnings">
          <RiderBtn variant="secondary" icon={Wallet}>
            Wallet &amp; Payouts
          </RiderBtn>
        </Link>
      </div>

      {/* Demand Heatmap */}
      {isActive && (
        <section className="mb-7">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
            Demand heatmap
          </h2>
          <DemandHeatmap
            centerLat={riderProfile?.currentLatitude ?? null}
            centerLng={riderProfile?.currentLongitude ?? null}
            cells={heatmapData ?? []}
            gridResolution={0.01}
            isLoading={loadingHeatmap}
            isError={heatmapError}
            isEmpty={!loadingHeatmap && !heatmapError && (heatmapData ?? []).length === 0}
            radiusKm={20}
          />
        </section>
      )}

      {/* Active deliveries */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            In progress
          </h2>
          {activeDeliveries.length > 3 && (
            <Link
              href="/rider/dashboard/deliveries"
              className="text-[11px] font-medium text-amber-600 hover:text-amber-700"
            >
              View all ({activeDeliveries.length})
            </Link>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-2">
            <RiderCardSkeleton />
            <RiderCardSkeleton />
          </div>
        ) : activeDeliveries.length === 0 ? (
          <div className="bg-white border border-zinc-200/70 px-5 py-8 text-center">
            <Package size={22} className="mx-auto text-zinc-300" />
            <p className="text-sm font-medium text-zinc-600 mt-2">No active deliveries</p>
            <p className="text-xs text-zinc-400 mt-1">Accept a delivery to see it here</p>
            <Link href="/rider/dashboard/deliveries" className="mt-3 inline-block">
              <RiderBtn variant="primary" size="sm" icon={Store}>
                Browse available
              </RiderBtn>
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {activeDeliveries.slice(0, 5).map((del, idx) => {
              const meta = statusMeta(del.status);
              const earnings = formatXAF(deliveryEarnings(del));
              const vendor = deliveryVendorName(del);
              const dest = deliveryDestAddr(del);
              const orderRef =
                (del.order?.orderNumber ?? del.orderNumber ?? del.orderId ?? '')
                  .slice(-8)
                  .toUpperCase() || '—';
              const totalTrip = formatKm(
                del.totalTripDistanceKm ??
                  del.restaurantToCustomerDistanceKm ??
                  del.distanceKm,
              );

              return (
                <button
                  key={del.id ?? del.orderId ?? del.order?.id ?? `del-${idx}`}
                  onClick={() => setSelectedDelivery(del)}
                  className="w-full bg-white border border-zinc-200/70 hover:border-zinc-300 transition-colors px-4 py-3 text-left"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-amber-50 rounded-[3px] flex items-center justify-center shrink-0">
                          <Store size={13} className="text-amber-500" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-800 truncate">
                            {vendor}
                          </p>
                          <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
                            {dest}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-emerald-600 tabular-nums">
                        {earnings}
                      </p>
                      {totalTrip && (
                        <p className="text-[11px] text-zinc-400 tabular-nums mt-0.5">
                          {totalTrip}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-2 pt-2 border-t border-zinc-100">
                    <RiderBadge variant={meta.variant}>{meta.label}</RiderBadge>
                    <span className="text-[11px] text-zinc-400">#{orderRef}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Delivery detail slide-over */}
      <RiderSlideOver
        open={!!selectedDelivery}
        onClose={() => setSelectedDelivery(null)}
        title={selectedDelivery ? deliveryVendorName(selectedDelivery) : ''}
      >
        {selectedDelivery && <DeliveryDetail delivery={selectedDelivery} />}
      </RiderSlideOver>
    </div>
  );
}

function StatTile({
  label,
  value,
  subtitle,
  icon: Icon,
  iconBg,
  iconColor,
}: {
  label: string;
  value: string;
  subtitle?: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}) {
  return (
    <div className="bg-white border border-zinc-200/70 px-4 py-3">
      <div className="flex items-center gap-2 mb-2">
        <div
          className={`w-7 h-7 rounded-[3px] flex items-center justify-center ${iconBg}`}
        >
          <Icon size={12} className={iconColor} />
        </div>
        <span className="text-[11px] font-medium text-zinc-500">{label}</span>
      </div>
      <p className="text-lg font-semibold text-zinc-900 tabular-nums tracking-tight">
        {value}
      </p>
      {subtitle && <p className="text-[11px] text-zinc-400 mt-0.5">{subtitle}</p>}
    </div>
  );
}

function DeliveryDetail({ delivery }: { delivery: DeliveryTask }) {
  const meta = statusMeta(delivery.status);
  const earnings = deliveryEarnings(delivery);
  const vendorName = deliveryVendorName(delivery);
  const destAddr = deliveryDestAddr(delivery);
  const orderRef =
    (delivery.order?.orderNumber ?? delivery.orderNumber ?? delivery.orderId ?? '')
      .slice(-8)
      .toUpperCase() || '—';

  const toRest = formatKm(delivery.riderToRestaurantDistanceKm);
  const toCust = formatKm(
    delivery.restaurantToCustomerDistanceKm ?? delivery.distanceKm,
  );
  const totalTrip = formatKm(delivery.totalTripDistanceKm);

  const items = delivery.order?.orderItems ?? delivery.orderItems ?? [];
  const pickupAddr = delivery.order?.vendorProfile
    ? [
        delivery.order.vendorProfile.addressLine1,
        delivery.order.vendorProfile.city,
      ]
        .filter(Boolean)
        .join(', ')
    : null;

  const isBeforePickup = delivery.status === 'ASSIGNED';
  const navUrl = isBeforePickup
    ? getRestaurantNavigationUrl(delivery)
    : getCustomerNavigationUrl(delivery);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Order
          </p>
          <p className="text-sm font-medium text-zinc-800 mt-0.5">#{orderRef}</p>
        </div>
        <RiderBadge variant={meta.variant} size="md">
          {meta.label}
        </RiderBadge>
      </div>

      {/* Pickup */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
          Pickup from
        </p>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-amber-50 rounded-[3px] flex items-center justify-center shrink-0">
            <Store size={15} className="text-amber-500" />
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-800">{vendorName}</p>
            {pickupAddr && <p className="text-xs text-zinc-500 mt-0.5">{pickupAddr}</p>}
          </div>
        </div>
      </div>

      {/* Destination */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
          Deliver to
        </p>
        <div className="flex items-start gap-2">
          <MapPin size={13} className="text-emerald-500 mt-0.5 shrink-0" />
          <p className="text-sm text-zinc-700">{destAddr || '—'}</p>
        </div>
      </div>

      {/* Distance metrics */}
      {(toRest || toCust || totalTrip) && (
        <div className="grid grid-cols-3 gap-2 bg-zinc-50 border border-zinc-200/70 p-3 rounded-[3px]">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
              To Restaurant
            </p>
            <p className="text-xs font-semibold text-zinc-800 mt-0.5 tabular-nums">
              {toRest ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
              Delivery
            </p>
            <p className="text-xs font-semibold text-zinc-800 mt-0.5 tabular-nums">
              {toCust ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
              Total Trip
            </p>
            <p className="text-xs font-semibold text-zinc-800 mt-0.5 tabular-nums">
              {totalTrip ?? toCust ?? '—'}
            </p>
          </div>
        </div>
      )}

      {/* Items */}
      {items.length > 0 && (
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
            Items ({items.length})
          </p>
          <div className="space-y-1">
            {items.map((item, idx) => (
              <div
                key={item.id ?? `${item.menuItemName ?? 'item'}-${idx}`}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-zinc-700 truncate">
                  {item.quantity && <span className="text-zinc-400 mr-1">×{item.quantity}</span>}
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

      {/* Payout */}
      <div className="bg-amber-50 border border-amber-100 px-4 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-600 mb-0.5">
          Payout
        </p>
        <p className="text-lg font-bold text-amber-800 tabular-nums">{formatXAF(earnings)}</p>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        {navUrl && (
          <a
            href={navUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-zinc-900 text-white rounded-[3px] hover:bg-zinc-800 transition-colors"
          >
            <ExternalLink size={13} />
            {isBeforePickup ? 'Navigate to Restaurant' : 'Navigate to Customer'}
          </a>
        )}
        <Link href="/rider/dashboard/deliveries" className="block">
          <RiderBtn variant="primary" className="w-full justify-center" icon={Bike}>
            Manage delivery
          </RiderBtn>
        </Link>
      </div>
    </div>
  );
}
