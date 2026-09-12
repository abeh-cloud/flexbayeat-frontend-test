// src/features/Rider/utils/format.ts

/**
 * Formats a numeric amount as XAF (Central African CFA franc).
 * Examples: formatXAF(1550) → "1 550 XAF"
 *           formatXAF("450232.10") → "450 232 XAF"
 */
export function formatXAF(amount: number | string | null | undefined): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : (amount ?? 0);
  const int = Math.round(num);
  return `${int.toLocaleString('fr-FR')} XAF`;
}

/**
 * Extract the rider's payout from a delivery task.
 * Real API: `riderPayout` (or `deliveryFee` as fallback).
 */
export function deliveryEarnings(
  delivery: {
    riderPayout?: string;
    deliveryFee?: string;
    earnings?: number;
    estimatedEarnings?: { netEarning?: number; base?: number };
  } | null | undefined,
): number {
  if (!delivery) return 0;
  const num = delivery.riderPayout ?? delivery.deliveryFee;
  if (num) return parseFloat(num);
  // legacy fallbacks
  return delivery.earnings
    ?? delivery.estimatedEarnings?.netEarning
    ?? delivery.estimatedEarnings?.base
    ?? 0;
}

/**
 * Extract vendor name.
 * Real API: delivery.order.vendorProfile.businessName
 * Fallback: delivery.vendorProfile.businessName → delivery.vendor.name
 */
export function deliveryVendorName(
  delivery: {
    order?: { vendorProfile?: { businessName?: string } };
    vendorProfile?: { businessName?: string };
    vendor?: { name?: string };
  } | null | undefined,
): string {
  if (!delivery) return 'Vendor';
  return delivery.order?.vendorProfile?.businessName
    ?? delivery.vendorProfile?.businessName
    ?? delivery.vendor?.name
    ?? 'Vendor';
}

/**
 * Extract delivery destination address.
 * Real API: delivery.order.deliveryAddress
 * Fallback: delivery.deliveryAddress
 */
export function deliveryDestAddr(
  delivery: {
    order?: { deliveryAddress?: { addressLine1?: string; city?: string; street?: string } };
    deliveryAddress?: { addressLine1?: string; city?: string; street?: string };
  } | null | undefined,
): string {
  const a = delivery?.order?.deliveryAddress ?? delivery?.deliveryAddress;
  if (!a) return '—';
  const parts = [a.addressLine1, a.city].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : (a.street ?? '—');
}