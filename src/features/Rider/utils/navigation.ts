// src/features/Rider/utils/navigation.ts
import type { DeliveryTask } from '../types';

export interface GeoCoords {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_METERS = 6_371_000;
export const PICKUP_GEOFENCE_METERS = 50;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Calculates great-circle distance in meters between two GPS coordinates. */
export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

export function getRestaurantCoords(delivery: DeliveryTask | null): GeoCoords | null {
  if (!delivery) return null;
  const lat =
    delivery.navigation?.restaurant?.latitude ??
    delivery.pickupLatitude ??
    delivery.order?.vendorProfile?.latitude ??
    delivery.vendorProfile?.latitude ??
    delivery.vendor?.latitude ??
    null;
  const lng =
    delivery.navigation?.restaurant?.longitude ??
    delivery.pickupLongitude ??
    delivery.order?.vendorProfile?.longitude ??
    delivery.vendorProfile?.longitude ??
    delivery.vendor?.longitude ??
    null;
  if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  return { latitude: Number(lat), longitude: Number(lng) };
}

export function getCustomerCoords(delivery: DeliveryTask | null): GeoCoords | null {
  if (!delivery) return null;
  const lat =
    delivery.navigation?.customer?.latitude ??
    delivery.dropLatitude ??
    delivery.order?.deliveryAddress?.latitude ??
    delivery.deliveryAddress?.latitude ??
    null;
  const lng =
    delivery.navigation?.customer?.longitude ??
    delivery.dropLongitude ??
    delivery.order?.deliveryAddress?.longitude ??
    delivery.deliveryAddress?.longitude ??
    null;
  if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  return { latitude: Number(lat), longitude: Number(lng) };
}

function buildGoogleMapsDirectionsUrl(
  dest: GeoCoords,
  origin?: GeoCoords | null,
): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${dest.latitude},${dest.longitude}`,
    travelmode: 'driving',
  });
  if (
    origin &&
    Number.isFinite(origin.latitude) &&
    Number.isFinite(origin.longitude)
  ) {
    params.set('origin', `${origin.latitude},${origin.longitude}`);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function getRestaurantNavigationUrl(
  delivery: DeliveryTask | null,
  riderPos?: GeoCoords | null,
): string | null {
  if (!delivery) return null;
  if (delivery.navigation?.restaurant?.googleMapsUrl) {
    return delivery.navigation.restaurant.googleMapsUrl;
  }
  const coords = getRestaurantCoords(delivery);
  return coords ? buildGoogleMapsDirectionsUrl(coords, riderPos) : null;
}

export function getCustomerNavigationUrl(
  delivery: DeliveryTask | null,
  riderPos?: GeoCoords | null,
): string | null {
  if (!delivery) return null;
  if (delivery.navigation?.customer?.googleMapsUrl) {
    return delivery.navigation.customer.googleMapsUrl;
  }
  const coords = getCustomerCoords(delivery);
  return coords ? buildGoogleMapsDirectionsUrl(coords, riderPos) : null;
}

export function getDistanceMetersToRestaurant(
  delivery: DeliveryTask | null,
  riderPos?: GeoCoords | null,
): number | null {
  if (!delivery || !riderPos) return null;
  const rest = getRestaurantCoords(delivery);
  if (!rest) return null;
  return haversineMeters(
    riderPos.latitude,
    riderPos.longitude,
    rest.latitude,
    rest.longitude,
  );
}

export function formatKm(km: number | string | null | undefined): string | null {
  if (km == null || km === '') return null;
  const num = typeof km === 'number' ? km : parseFloat(km);
  if (!Number.isFinite(num)) return null;
  return `${num.toFixed(2).replace(/\.00$/, '.0').replace(/(\.\d)0$/, '$1')} km`;
}

/**
 * Attempts a fresh high-accuracy browser GPS fix within 5 seconds,
 * falling back to the last tracked GPS position if unavailable.
 */
export function resolveFreshRiderCoords(
  fallback?: GeoCoords | null,
): Promise<GeoCoords | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve(fallback ?? null);
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      () => {
        resolve(fallback ?? null);
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 3000 },
    );
  });
}
