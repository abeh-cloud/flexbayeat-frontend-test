// src/features/Rider/components/PickupModal.tsx
'use client';
import { useState, useRef } from 'react';
import Image from 'next/image';
import {
  Camera,
  X,
  Store,
  Check,
  MapPin,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { RiderBottomSheet, RiderBtn } from './RiderUI';
import { formatXAF, deliveryVendorName } from '../utils/format';
import {
  getDistanceMetersToRestaurant,
  getRestaurantNavigationUrl,
  PICKUP_GEOFENCE_METERS,
  type GeoCoords,
} from '../utils/navigation';
import type { DeliveryTask } from '../types';

interface PickupModalProps {
  open: boolean;
  delivery: DeliveryTask | null;
  riderPosition?: GeoCoords | null;
  onRefreshGps?: () => void;
  isRefreshingGps?: boolean;
  geofenceError?: string | null;
  onConfirm: (data: { note?: string; photo?: File }) => void;
  isPending: boolean;
  onClose: () => void;
}

export function PickupModal({
  open,
  delivery,
  riderPosition,
  onRefreshGps,
  isRefreshingGps,
  geofenceError,
  onConfirm,
  isPending,
  onClose,
}: PickupModalProps) {
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    setNote('');
    setPhoto(null);
    setPhotoPreview(null);
    onClose();
  };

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

  const handleConfirm = () => {
    if (!delivery?.id) return;
    onConfirm({ note: note.trim() || undefined, photo: photo ?? undefined });
  };

  if (!delivery) return null;

  const vendorName = deliveryVendorName(delivery);
  const items = delivery.order?.orderItems ?? delivery.orderItems ?? [];
  const distanceMeters = getDistanceMetersToRestaurant(delivery, riderPosition);
  const roundedMeters = distanceMeters != null ? Math.round(distanceMeters) : null;
  const isWithinGeofence =
    roundedMeters != null && roundedMeters <= PICKUP_GEOFENCE_METERS;
  const isTooFar =
    roundedMeters != null && roundedMeters > PICKUP_GEOFENCE_METERS;
  const restaurantNavUrl = getRestaurantNavigationUrl(delivery, riderPosition);

  return (
    <RiderBottomSheet open={open} onClose={handleClose} title="Confirm Pickup">
      <div className="space-y-4">
        {/* Vendor */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
              Pickup from
            </p>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-amber-50 rounded-[3px] flex items-center justify-center shrink-0">
                <Store size={13} className="text-amber-500" />
              </div>
              <p className="text-sm font-medium text-zinc-800">{vendorName}</p>
            </div>
          </div>
          {restaurantNavUrl && (
            <a
              href={restaurantNavUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-[3px] hover:bg-amber-100 transition-colors shrink-0"
            >
              <ExternalLink size={12} />
              Maps
            </a>
          )}
        </div>

        {/* 50m Geofence status banner */}
        {isWithinGeofence && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-[3px] px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-emerald-800">
              <MapPin size={13} className="text-emerald-600 shrink-0" />
              <span>
                Within 50m pickup zone (<strong>{roundedMeters}m</strong> away)
              </span>
            </div>
          </div>
        )}

        {isTooFar && (
          <div className="bg-amber-50 border border-amber-200 rounded-[3px] px-3 py-2.5 space-y-2">
            <div className="flex items-start gap-2 text-xs text-amber-900">
              <AlertTriangle size={14} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Move closer to the restaurant ({roundedMeters}m away)
                </p>
                <p className="text-amber-700 mt-0.5">
                  You must be within {PICKUP_GEOFENCE_METERS}m of {vendorName} to confirm pickup.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {onRefreshGps && (
                <button
                  type="button"
                  onClick={onRefreshGps}
                  disabled={isRefreshingGps}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white border border-amber-300 text-amber-800 rounded-[3px] hover:bg-amber-100 disabled:opacity-50"
                >
                  <RefreshCw size={11} className={isRefreshingGps ? 'animate-spin' : ''} />
                  Refresh GPS
                </button>
              )}
              {restaurantNavUrl && (
                <a
                  href={restaurantNavUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-amber-600 text-white rounded-[3px] hover:bg-amber-700"
                >
                  <ExternalLink size={11} />
                  Navigate to Restaurant
                </a>
              )}
            </div>
          </div>
        )}

        {riderPosition == null && (
          <div className="bg-zinc-50 border border-zinc-200 rounded-[3px] px-3 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-zinc-600">
              <MapPin size={13} className="text-zinc-400 shrink-0" />
              <span>GPS required to verify 50m proximity to restaurant.</span>
            </div>
            {onRefreshGps && (
              <button
                type="button"
                onClick={onRefreshGps}
                disabled={isRefreshingGps}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-white border border-zinc-300 text-zinc-700 rounded-[3px] hover:bg-zinc-100 shrink-0"
              >
                <RefreshCw size={11} className={isRefreshingGps ? 'animate-spin' : ''} />
                Locate
              </button>
            )}
          </div>
        )}

        {geofenceError && (
          <div className="bg-red-50 border border-red-200 rounded-[3px] px-3 py-2 text-xs text-red-700">
            {geofenceError}
          </div>
        )}

        {/* Items to pick up */}
        {items.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
              Items ({items.length})
            </p>
            <div className="bg-zinc-50 border border-zinc-100 rounded-[3px] px-3 py-2 space-y-1">
              {items.map((item, idx) => (
                <div
                  key={item.id ?? `${item.menuItemName ?? 'item'}-${idx}`}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-zinc-700">
                    {item.quantity && <span className="text-zinc-400 mr-1">×{item.quantity}</span>}
                    {item.menuItemName ?? 'Item'}
                  </span>
                  {item.totalPrice && (
                    <span className="text-zinc-600 font-medium tabular-nums shrink-0 ml-2">
                      {formatXAF(item.totalPrice)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Note */}
        <div>
          <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">
            Note (optional)
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Picked up sealed bag from counter…"
            rows={2}
            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-[2px] focus:outline-none focus:border-amber-500 transition-colors resize-none text-zinc-800 placeholder:text-zinc-400"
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
                alt="Pickup preview"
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
              className="w-full h-20 border-2 border-dashed border-zinc-200 rounded-[3px] flex flex-col items-center justify-center gap-1 hover:border-zinc-300 hover:bg-zinc-50 transition-colors"
            >
              <Camera size={16} className="text-zinc-300" />
              <span className="text-[11px] font-medium text-zinc-400">Add photo</span>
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

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <RiderBtn
            variant="primary"
            icon={Check}
            onClick={handleConfirm}
            loading={isPending}
            disabled={isPending}
            className="flex-1 justify-center"
          >
            Confirm Pickup
          </RiderBtn>
          <RiderBtn variant="ghost" onClick={handleClose} disabled={isPending}>
            Cancel
          </RiderBtn>
        </div>
      </div>
    </RiderBottomSheet>
  );
}
