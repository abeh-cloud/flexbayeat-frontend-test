// src/lib/googleMaps.ts
// Google Maps utility — Places autocomplete (new API), reverse geocode, static map

import { importLibrary, setOptions } from '@googlemaps/js-api-loader';

const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;

// Initialise the loader so importLibrary() resolves — idempotent
if (typeof window !== 'undefined' && GOOGLE_KEY) {
  setOptions({ key: GOOGLE_KEY, v: 'weekly' });
}

// ── Types ────────────────────────────────────────────────────────────────────

export interface GooglePlacePrediction {
  placeId: string;
  formatted: string;
}

export interface GooglePlaceDetails {
  formatted: string;
  addressLine1: string;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface GooglePlacesNewStatic {
  fetchAutocompletePredictions(request: {
    input: string;
    includedRegionCodes?: string[];
    includedPrimaryTypes?: string[];
  }): Promise<{
    predictions: Array<{ placeId: string; text: { toString(): string } }>;
  }>;
  fetchFields(request: {
    placeId: string;
    fields: string[];
  }): Promise<{
    addressComponents?: Array<{ types: string[]; longText?: string }>;
    location?: { lat?: number; lng?: number };
    formattedAddress?: string;
  }>;
}

// ── Autocomplete (Places API New — Place.fetchAutocompletePredictions) ───────

export async function fetchPlaceSuggestions(
  input: string,
): Promise<GooglePlacePrediction[]> {
  if (input.length < 3 || !GOOGLE_KEY) return [];

  try {
    await importLibrary('places');
    const PlaceApi = google.maps.places.Place as unknown as GooglePlacesNewStatic;
    const { predictions } = await PlaceApi.fetchAutocompletePredictions({
      input,
      includedRegionCodes: ['cm'],
      // Restrict to addresses to avoid mixed business/address results
      includedPrimaryTypes: ['street_address', 'premise', 'subpremise', 'locality'],
    });

    return predictions.map((p) => ({
      placeId: p.placeId,
      formatted: p.text.toString(),
    }));
  } catch {
    return [];
  }
}

// ── Place details (coordinates + address components) ────────────────────────

export async function fetchPlaceDetails(placeId: string): Promise<GooglePlaceDetails | null> {
  if (!GOOGLE_KEY) return null;

  try {
    await importLibrary('places');
    const PlaceApi = google.maps.places.Place as unknown as GooglePlacesNewStatic;
    const place = await PlaceApi.fetchFields({
      placeId,
      fields: ['addressComponents', 'location', 'formattedAddress'],
    });

    const components = place.addressComponents ?? [];
    const getComponent = (types: string[]): string =>
      components.find((c: { types: string[]; longText?: string }) => types.some((t: string) => c.types.includes(t)))?.longText ?? '';

    const street = getComponent(['street_number', 'subpremise']);
    const route = getComponent(['route']);
    const addressLine1 = [street, route].filter(Boolean).join(' ');
    const city = getComponent(['locality', 'postal_town']);
    const region = getComponent(['administrative_area_level_1']);
    const country = getComponent(['country']);

    const lat = place.location?.lat ?? 0;
    const lng = place.location?.lng ?? 0;

    return {
      formatted: place.formattedAddress ?? '',
      addressLine1: addressLine1 || getComponent(['sublocality', 'neighborhood']) || city,
      city,
      region,
      country,
      latitude: lat,
      longitude: lng,
    };
  } catch {
    return null;
  }
}

// ── Reverse geocode (GPS coords → address) ───────────────────────────────────

export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<GooglePlaceDetails | null> {
  if (!GOOGLE_KEY) return null;

  try {
    await importLibrary('geocoding');
    const geocoder = new google.maps.Geocoder();

    const { results } = await new Promise<{ results: google.maps.GeocoderResult[] }>(
      (resolve, reject) => {
        geocoder.geocode(
          { location: { lat, lng } },
          (results, status) => {
            if (status === google.maps.GeocoderStatus.OK && results?.length) {
              resolve({ results });
            } else {
              reject(new Error(`Geocoder status: ${status}`));
            }
          }
        );
      }
    );

    const result = results[0];
    const components = result.address_components ?? [];
    const getComponent = (types: string[]): string =>
      components.find((c) => types.some((t) => c.types.includes(t)))?.long_name ?? '';

    const street = getComponent(['street_number', 'subpremise']);
    const route = getComponent(['route']);
    const addressLine1 = [street, route].filter(Boolean).join(' ');
    const city = getComponent(['locality', 'postal_town']);
    const region = getComponent(['administrative_area_level_1']);
    const country = getComponent(['country']);

    return {
      formatted: result.formatted_address,
      addressLine1: addressLine1 || getComponent(['sublocality', 'neighborhood']) || city,
      city,
      region,
      country,
      latitude: lat,
      longitude: lng,
    };
  } catch {
    return null;
  }
}

// ── Static map URL ───────────────────────────────────────────────────────────

export function staticMapUrl(lat: number, lng: number): string | null {
  if (!GOOGLE_KEY) return null;
  return `https://maps.googleapis.com/maps/api/staticmap?center=${lat},${lng}&zoom=14&size=600x200&markers=color:orange%7C${lat},${lng}&key=${GOOGLE_KEY}`;
}