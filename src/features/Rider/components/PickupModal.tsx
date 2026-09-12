// src/features/Rider/components/PickupModal.tsx
'use client';
import { useState, useRef } from 'react';
import { Camera, X, Package, Store, Check } from 'lucide-react';
import { RiderBottomSheet, RiderBtn } from './RiderUI';
import { formatXAF } from '../utils/format';
import type { DeliveryTask } from '../types';

interface PickupModalProps {
  open: boolean;
  delivery: DeliveryTask | null;
  onConfirm: (data: { note?: string; photo?: File }) => void;
  isPending: boolean;
  onClose: () => void;
}

export function PickupModal({ open, delivery, onConfirm, isPending, onClose }: PickupModalProps) {
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Reset state when modal opens/closes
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

  const vendorName =
    delivery.vendorProfile?.businessName ??
    delivery.vendorProfile?.name ??
    delivery.vendor?.businessName ??
    delivery.vendor?.name ??
    'Vendor';

  const items = delivery.orderItems ?? [];

  return (
    <RiderBottomSheet open={open} onClose={handleClose} title="Confirm Pickup">
      <div className="space-y-4">
        {/* Vendor */}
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

        {/* Items to pick up */}
        {items.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
              Items ({items.length})
            </p>
            <div className="bg-zinc-50 border border-zinc-100 rounded-[3px] px-3 py-2 space-y-1">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-sm">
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
            placeholder="Any comments about the pickup…"
            rows={2}
            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-[2px] focus:outline-none focus:border-amber-500 transition-colors resize-none text-zinc-800 placeholder:text-zinc-400"
          />
        </div>

        {/* Photo */}
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
            Photo
          </p>
          {photoPreview ? (
            <div className="relative inline-block">
              <img
                src={photoPreview}
                alt="Pickup preview"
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