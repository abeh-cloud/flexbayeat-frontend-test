// src/app/buyer/account/addresses/page.tsx
'use client';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, MapPin, Star, Trash2, Pencil, Loader2, AlertCircle, X, Home, Briefcase } from 'lucide-react';
import { useAddressesQuery } from '@/features/Addresses/hooks/useAddressesQuery';
import { useAddressMutation } from '@/features/Addresses/hooks/useAddressMutation';
import { AddressForm } from '@/features/Addresses/components/AddressForm';
import { Address, AddressPayload } from '@/features/Addresses/types';

type DrawerMode = 'add' | 'edit' | null;

const LABEL_ICONS: Record<string, React.ElementType> = {
  Home,
  Office: Briefcase,
};

function labelIcon(label: string) {
  return LABEL_ICONS[label] ?? MapPin;
}

export default function AddressesPage() {
  const { addresses, isLoadingAddresses, isErrorAddresses, refetchAddresses } =
    useAddressesQuery();
  const { createAddress, isCreating, updateAddress, isUpdating, deleteAddress, isDeleting } =
    useAddressMutation();

  const [drawerMode, setDrawerMode] = useState<DrawerMode>(null);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const openAdd = () => {
    setFormError(null);
    setEditingAddress(null);
    setDrawerMode('add');
  };

  const openEdit = (address: Address) => {
    setFormError(null);
    setEditingAddress(address);
    setDrawerMode('edit');
  };

  const closeDrawer = () => {
    setFormError(null);
    setDrawerMode(null);
    setEditingAddress(null);
  };

  const handleCreate = (payload: AddressPayload) => {
    setFormError(null);
    createAddress(payload, {
      onSuccess: closeDrawer,
      onError: (err: Error) => {
        setFormError(err.message || 'Failed to save address.');
      },
    });
  };

  const handleUpdate = (payload: AddressPayload) => {
    if (!editingAddress) return;
    setFormError(null);
    updateAddress(
      { id: editingAddress.id, payload },
      {
        onSuccess: closeDrawer,
        onError: (err: Error) => {
          setFormError(err.message || 'Failed to update address.');
        },
      }
    );
  };

  const handleDelete = (id: string) => {
    setDeletingId(id);
    deleteAddress(id, {
      onSettled: () => setDeletingId(null),
    });
  };

  // ─── Loading skeleton ───────────────────────────────────────────────────────
  if (isLoadingAddresses) {
    return (
      <div className="py-8 space-y-3">
        <div className="h-6 w-48 bg-zinc-100 animate-pulse" />
        {[1, 2].map((i) => (
          <div key={i} className="border border-zinc-200/70 px-5 py-4 space-y-2">
            <div className="h-4 w-32 bg-zinc-100 animate-pulse" />
            <div className="h-3 w-56 bg-zinc-100 animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  // ─── Error state ─────────────────────────────────────────────────────────────
  if (isErrorAddresses) {
    return (
      <div className="py-8">
        <div className="flex items-start gap-3 border border-red-200 bg-red-50 px-5 py-4">
          <AlertCircle size={16} className="text-red-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-bold text-red-700">Failed to load addresses</p>
            <p className="text-xs text-red-600">
              Something went wrong.{' '}
              <button
                onClick={() => refetchAddresses()}
                className="underline font-semibold"
              >
                Try again
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-base font-semibold text-zinc-900">Saved Addresses</h1>
        <button
          onClick={openAdd}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-amber-500 text-white hover:bg-zinc-800 transition-colors rounded-[3px]"
        >
          <Plus size={13} />
          Add
        </button>
      </div>

      {/* Empty state */}
      {addresses.length === 0 && (
        <div className="border border-dashed border-zinc-200 px-6 py-12 flex flex-col items-center text-center gap-4">
          <div className="w-10 h-10 bg-zinc-50 flex items-center justify-center">
            <MapPin size={18} className="text-zinc-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-900">No saved addresses</p>
            <p className="text-xs text-zinc-500 mt-1">
              Add an address to speed up checkout
            </p>
          </div>
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 transition-colors"
          >
            <Plus size={13} />
            Add First Address
          </button>
        </div>
      )}

      {/* Address list */}
      {addresses.length > 0 && (
        <div className="space-y-2">
          {addresses.map((address) => {
            const Icon = labelIcon(address.label);
            return (
              <div
                key={address.id}
                className={`border px-4 py-3.5 transition-colors ${
                  address.isDefault ? 'border-zinc-300 bg-zinc-50' : 'border-zinc-200/70 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className={`w-8 h-8 rounded-[3px] flex items-center justify-center shrink-0 ${
                      address.isDefault ? 'bg-zinc-800' : 'bg-zinc-50'
                    }`}>
                      <Icon size={14} className={address.isDefault ? 'text-white' : 'text-zinc-400'} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-zinc-800">{address.label}</span>
                        {address.isDefault && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-zinc-500 bg-zinc-100 px-1.5 py-0.5">
                            <Star size={9} />
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        {address.addressLine1}
                        {address.addressLine2 ? `, ${address.addressLine2}` : ''}
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        {address.city}, {address.region}
                      </p>
                      {address.deliveryInstructions && (
                        <p className="text-[11px] text-zinc-400 mt-1 italic">
                          &ldquo;{address.deliveryInstructions}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(address)}
                      title="Edit address"
                      className="p-1.5 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-50 transition-colors"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(address.id)}
                      disabled={isDeleting && deletingId === address.id}
                      title="Remove address"
                      className="p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40"
                    >
                      {isDeleting && deletingId === address.id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Drawer */}
      <AnimatePresence>
        {drawerMode && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
              onClick={closeDrawer}
            />

            {/* Slide-in panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-white flex flex-col shadow-xl"
            >
              {/* Drawer header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                  {drawerMode === 'add' ? 'Add Address' : 'Edit Address'}
                </h2>
                <button
                  onClick={closeDrawer}
                  className="p-1 text-zinc-400 hover:text-zinc-700 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Drawer body */}
              <div className="flex-1 overflow-y-auto px-5 py-5">
                <AddressForm
                  onSuccess={drawerMode === 'add' ? handleCreate : handleUpdate}
                  isLoading={drawerMode === 'add' ? isCreating : isUpdating}
                  submitLabel={drawerMode === 'add' ? 'Save Address' : 'Update Address'}
                  serverError={formError}
                  defaultValues={
                    editingAddress
                      ? {
                          label: editingAddress.label,
                          addressLine1: editingAddress.addressLine1,
                          addressLine2: editingAddress.addressLine2,
                          city: editingAddress.city,
                          region: editingAddress.region,
                          country: editingAddress.country,
                          latitude: editingAddress.latitude,
                          longitude: editingAddress.longitude,
                          deliveryInstructions: editingAddress.deliveryInstructions,
                          isDefault: editingAddress.isDefault,
                        }
                      : undefined
                  }
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}