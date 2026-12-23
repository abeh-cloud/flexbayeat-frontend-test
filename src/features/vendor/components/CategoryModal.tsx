// src/features/Vendor/components/CategoryModal.tsx
'use client';
import React, { useState, useEffect } from 'react';
import { X, Loader2, Tag, Check, AlertCircle } from 'lucide-react';
import { CreateCategoryPayload } from '../types/menu.types';

const PRESET_CATEGORIES: { name: string; description: string }[] = [
  { name: 'Main dishes', description: 'Hearty main course meals and entrees' },
  { name: 'Traditional dishes', description: 'Authentic local specialties and cultural recipes' },
  { name: 'Snacks', description: 'Light bites, small chops, and quick eats' },
  { name: 'Chilled drinks', description: 'Cold beverages, smoothies, and refreshments' },
];

const labelCls = 'block text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-1.5';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateCategoryPayload) => void;
  isLoading: boolean;
  existingCategoryNames?: string[];
  serverError?: string | null;
}

export function CategoryModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  existingCategoryNames = [],
  serverError,
}: CategoryModalProps) {
  const [creatingName, setCreatingName] = useState<string | null>(null);

  // Reset per-card state whenever the modal opens fresh
  useEffect(() => {
    if (isOpen) setCreatingName(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const available = PRESET_CATEGORIES.filter(
    (c) => !existingCategoryNames.includes(c.name)
  );

  const handleSelect = (cat: { name: string; description: string }) => {
    setCreatingName(cat.name);
    onSubmit({ name: cat.name, description: cat.description, isActive: true });
  };

  // Reset tracking when modal closes
  const handleClose = () => {
    setCreatingName(null);
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center px-4 pointer-events-none">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md pointer-events-auto">
          {/* Header */}
          <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-zinc-100">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                <Tag size={15} className="text-amber-600" />
              </div>
              <h2 className="text-sm font-black uppercase tracking-tight text-zinc-900">
                Add Category
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded-lg transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <div className="px-6 py-5 space-y-4">
            {serverError && (
              <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                <AlertCircle size={15} className="text-red-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-red-800">Action failed</p>
                  <p className="mt-0.5 text-red-600 leading-relaxed">{serverError}</p>
                </div>
              </div>
            )}

            {available.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-sm font-medium text-zinc-600">All categories added</p>
                <p className="text-xs text-zinc-400 mt-1">You&apos;ve added every available category.</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className={labelCls}>Choose a category</p>
                {available.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    disabled={creatingName !== null}
                    onClick={() => handleSelect(cat)}
                    className="w-full flex items-start gap-3 px-4 py-3 rounded-xl border border-zinc-200 hover:border-amber-400 hover:bg-amber-50/30 transition-all text-left group disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-amber-200 transition-colors">
                      {creatingName === cat.name ? (
                        <Loader2 size={14} className="animate-spin text-amber-600" />
                      ) : (
                        <Check size={14} className="text-amber-600" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-800">{cat.name}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">{cat.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 border border-zinc-200 rounded-lg text-sm font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
              >
                {available.length === 0 ? 'Close' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}