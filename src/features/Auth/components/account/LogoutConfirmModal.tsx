// src/features/Auth/components/account/LogoutConfirmModal.tsx
"use client";
import React, { useState } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { motion } from "framer-motion";

interface LogoutConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  onConfirmAll?: () => void;
  isLoading: boolean;
  isLoadingAll?: boolean;
}

export function LogoutConfirmModal({
  open,
  onCancel,
  onConfirm,
  onConfirmAll,
  isLoading,
  isLoadingAll = false,
}: LogoutConfirmModalProps) {
  const [logoutAll, setLogoutAll] = useState(false);

  if (!open) return null;

  const isPending = isLoading || isLoadingAll;

  const handleConfirm = () => {
    if (logoutAll && onConfirmAll) {
      onConfirmAll();
    } else {
      onConfirm();
    }
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        className="fixed inset-0 bg-black/40 z-40"
        onClick={onCancel}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />

      {/* Modal */}
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center px-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <div className="w-full max-w-sm bg-white border border-zinc-200 rounded-[2px] shadow-sm">
          {/* Header */}
          <div className="px-6 py-5 border-b border-zinc-100 flex items-center justify-between">
            <h2 className="text-base font-black uppercase tracking-tight text-zinc-900">
              Sign out
            </h2>
          </div>

          {/* Body */}
          <div className="px-6 py-5 space-y-4">
            <p className="text-sm text-zinc-500 font-medium leading-relaxed">
              Are you sure you want to sign out of your FlexbayEats account?
            </p>

            {onConfirmAll && (
              <label className="flex items-start gap-2.5 pt-2 cursor-pointer select-none border-t border-zinc-100">
                <input
                  type="checkbox"
                  checked={logoutAll}
                  onChange={(e) => setLogoutAll(e.target.checked)}
                  disabled={isPending}
                  className="mt-0.5 h-4 w-4 rounded-[2px] accent-amber-500 cursor-pointer"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                    <ShieldAlert size={13} className="text-amber-600" />
                    Sign out from all devices
                  </span>
                  <p className="text-[11px] text-zinc-400">
                    Terminates all other active web and mobile sessions.
                  </p>
                </div>
              </label>
            )}
          </div>

          {/* Actions */}
          <div className="px-6 pb-6 flex gap-3">
            <button
              type="button"
              onClick={onCancel}
              disabled={isPending}
              className="flex-1 py-3 border border-zinc-300 text-xs font-bold uppercase tracking-widest text-zinc-600 hover:bg-zinc-50 transition-colors duration-150 disabled:opacity-40 rounded-[2px]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isPending}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-red-500 hover:bg-red-600 disabled:bg-red-300 text-white text-xs font-bold uppercase tracking-widest transition-colors duration-150 rounded-[2px]"
            >
              {isPending ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> Signing out...
                </>
              ) : logoutAll ? (
                "Sign out all"
              ) : (
                "Sign out"
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
