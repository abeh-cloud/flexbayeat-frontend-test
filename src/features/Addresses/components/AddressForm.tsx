// src/features/Addresses/components/AddressForm.tsx
'use client';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Search, LocateFixed, Loader2, X, MapPin, AlertCircle } from 'lucide-react';
import { AddressPayload } from '../types';

import {
  fetchPlaceSuggestions,
  fetchPlaceDetails,
  reverseGeocode,
  staticMapUrl,
  GooglePlacePrediction,
  GooglePlaceDetails,
} from '@/lib/googleMaps';

const schema = z.object({
  label: z.string().min(1, 'Label is required'),
  addressLine1: z.string().min(1, 'Address is required'),
  addressLine2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  region: z.string().min(1, 'Region is required'),
  country: z.string(),
  latitude: z.number({ message: 'Select an address from suggestions' }),
  longitude: z.number({ message: 'Select an address from suggestions' }),
  deliveryInstructions: z.string().optional(),
  isDefault: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

const inputCls = (err?: boolean) =>
  `w-full px-4 py-3 bg-white border text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition-colors duration-150 ${
    err ? 'border-red-400 focus:border-red-400' : 'border-zinc-200 focus:border-amber-500'
  }`;
const labelCls = 'block text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-1.5';
const errorCls = 'text-xs text-red-500 font-medium mt-1';

interface AddressFormProps {
  onSuccess: (payload: AddressPayload) => void;
  isLoading: boolean;
  defaultValues?: Partial<FormValues>;
  submitLabel?: string;
  serverError?: string | null;
}

export function AddressForm({
  onSuccess,
  isLoading,
  defaultValues,
  submitLabel = 'Save Address',
  serverError,
}: AddressFormProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GooglePlacePrediction[]>([]);
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      country: 'CMR',
      isDefault: false,
      ...defaultValues,
    },
  });

  const lat = useWatch({ control, name: 'latitude' });
  const lng = useWatch({ control, name: 'longitude' });
  const showMap = Boolean(lat && lng);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target as Node)) {
        setSuggestions([]);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Google Places autocomplete
  const fetchSuggestions = useCallback(async (value: string) => {
    if (value.length < 3) {
      setSuggestions([]);
      return;
    }
    setIsFetchingSuggestions(true);
    const predictions = await fetchPlaceSuggestions(value);
    setSuggestions(predictions);
    setIsFetchingSuggestions(false);
  }, []);

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(value), 400);
  };

  const handleSelectSuggestion = async (prediction: GooglePlacePrediction) => {
    setSuggestions([]);
    setQuery(prediction.formatted);
    setIsFetchingSuggestions(true);
    const details = await fetchPlaceDetails(prediction.placeId);
    if (details) {
      setValue('addressLine1', details.addressLine1, { shouldValidate: true });
      setValue('city', details.city, { shouldValidate: true });
      setValue('region', details.region, { shouldValidate: true });
      setValue('latitude', details.latitude, { shouldValidate: true });
      setValue('longitude', details.longitude, { shouldValidate: true });
      setQuery(details.formatted || prediction.formatted);
    }
    setIsFetchingSuggestions(false);
  };

  const clearSearch = () => {
    setQuery('');
    setSuggestions([]);
    setValue('addressLine1', '');
    setValue('city', '');
    setValue('region', '');
    // @ts-expect-error — intentionally clearing number field
    setValue('latitude', undefined);
    // @ts-expect-error — intentionally clearing number field
    setValue('longitude', undefined);
  };

  // Reverse geocode detected GPS coords
  const handleDetect = () => {
    if (!navigator.geolocation) return;
    setIsDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: detectedLat, longitude: detectedLng } = pos.coords;
        const details = await reverseGeocode(detectedLat, detectedLng);
        if (details) {
          setValue('addressLine1', details.addressLine1, { shouldValidate: true });
          setValue('city', details.city, { shouldValidate: true });
          setValue('region', details.region, { shouldValidate: true });
          setValue('latitude', details.latitude, { shouldValidate: true });
          setValue('longitude', details.longitude, { shouldValidate: true });
          setQuery(details.formatted);
        } else {
          setValue('latitude', detectedLat, { shouldValidate: true });
          setValue('longitude', detectedLng, { shouldValidate: true });
        }
        setIsDetecting(false);
      },
      () => setIsDetecting(false),
      { timeout: 10000 }
    );
  };

  const onSubmit = (values: FormValues) => {
    onSuccess({
      label: values.label,
      addressLine1: values.addressLine1,
      addressLine2: values.addressLine2,
      city: values.city,
      region: values.region,
      country: values.country,
      latitude: values.latitude,
      longitude: values.longitude,
      deliveryInstructions: values.deliveryInstructions,
      isDefault: values.isDefault,
    });
  };

  // Google static map preview
  const mapPreviewUrl = lat && lng ? staticMapUrl(lat, lng) : null;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {serverError && (
        <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold text-red-800">Failed to save address</p>
            <p className="mt-0.5 text-red-600 leading-relaxed">{serverError}</p>
          </div>
        </div>
      )}
      {/* Label */}
      <div>
        <label className={labelCls}>Address Label</label>
        <input
          {...register('label')}
          placeholder="e.g. Home, Office, Mum's place"
          className={inputCls(!!errors.label)}
        />
        {errors.label && <p className={errorCls}>{errors.label.message}</p>}
      </div>

      {/* Search + Detect */}
      <div>
        <label className={labelCls}>Search Address</label>
        <div className="relative" ref={suggestionsRef}>
          <div className="relative flex items-center">
            <Search size={15} className="absolute left-3.5 text-zinc-400 pointer-events-none" />
            <input
              value={query}
              onChange={handleQueryChange}
              placeholder="Search street, neighbourhood, city…"
              className={`${inputCls(!!errors.addressLine1)} pl-10 pr-20`}
            />
            <div className="absolute right-2 flex items-center gap-1">
              {query && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="p-1.5 text-zinc-400 hover:text-zinc-600 transition-colors"
                >
                  <X size={13} />
                </button>
              )}
              {isFetchingSuggestions && (
                <Loader2 size={14} className="text-zinc-400 animate-spin" />
              )}
              <button
                type="button"
                onClick={handleDetect}
                disabled={isDetecting}
                title="Detect my location"
                className="p-1.5 text-zinc-400 hover:text-amber-500 transition-colors disabled:opacity-40"
              >
                {isDetecting ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <LocateFixed size={14} />
                )}
              </button>
            </div>
          </div>

          {/* Suggestions dropdown */}
          {suggestions.length > 0 && (
            <div className="absolute z-50 left-0 right-0 top-full mt-0.5 bg-white border border-zinc-200 shadow-md">
              {suggestions.map((prediction) => (
                <button
                  key={prediction.placeId}
                  type="button"
                  onClick={() => handleSelectSuggestion(prediction)}
                  className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-amber-50 border-b border-zinc-100 last:border-0 transition-colors"
                >
                  <MapPin size={13} className="text-amber-500 mt-0.5 shrink-0" />
                  <span className="text-sm text-zinc-700 leading-snug">
                    {prediction.formatted}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        {errors.addressLine1 && !query && (
          <p className={errorCls}>Please search and select an address</p>
        )}
        {errors.latitude && (
          <p className={errorCls}>Please select an address from the suggestions</p>
        )}
      </div>

      {/* Map preview — shown after coordinates are set */}
      {showMap && mapPreviewUrl && (
        <div className="border border-zinc-200 overflow-hidden">
          <div className="px-3 py-2 bg-zinc-50 border-b border-zinc-200 flex items-center gap-2">
            <MapPin size={12} className="text-amber-500" />
            <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
              Location Preview
            </span>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={mapPreviewUrl}
            alt="Map preview of selected address"
            className="w-full h-40 object-cover"
          />
        </div>
      )}

      {/* Address Line 2 */}
      <div>
        <label className={labelCls}>
          Apartment / Floor / Unit{' '}
          <span className="normal-case tracking-normal font-normal text-zinc-400">(optional)</span>
        </label>
        <input
          {...register('addressLine2')}
          placeholder="e.g. Apt 4B, 2nd floor, Near the blue gate"
          className={inputCls()}
        />
      </div>

      {/* City + Region */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>City</label>
          <input
            {...register('city')}
            placeholder="City"
            className={inputCls(!!errors.city)}
          />
          {errors.city && <p className={errorCls}>{errors.city.message}</p>}
        </div>
        <div>
          <label className={labelCls}>Region</label>
          <input
            {...register('region')}
            placeholder="Region"
            className={inputCls(!!errors.region)}
          />
          {errors.region && <p className={errorCls}>{errors.region.message}</p>}
        </div>
      </div>

      {/* Delivery instructions */}
      <div>
        <label className={labelCls}>
          Delivery Instructions{' '}
          <span className="normal-case tracking-normal font-normal text-zinc-400">(optional)</span>
        </label>
        <textarea
          {...register('deliveryInstructions')}
          rows={3}
          placeholder="e.g. Call when arriving, green gate on the left, leave with security…"
          className={`${inputCls()} resize-none`}
        />
      </div>

      {/* Set as default */}
      <label className="flex items-center gap-3 cursor-pointer group">
        <input
          type="checkbox"
          {...register('isDefault')}
          className="w-4 h-4 cursor-pointer"
        />
        <span className="text-sm font-medium text-zinc-700 group-hover:text-zinc-900 transition-colors">
          Set as default delivery address
        </span>
      </label>

      {/* Submit */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full flex rounded-md items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold tracking-widest px-6 py-3.5 transition-colors duration-150"
      >
        {isLoading && <Loader2 size={15} className="animate-spin" />}
        {submitLabel}
      </button>
    </form>
  );
}