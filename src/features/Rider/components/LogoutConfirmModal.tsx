// src/features/Rider/components/LogoutConfirmModal.tsx
'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { X, LogOut, AlertTriangle } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isPending: boolean;
}

export function LogoutConfirmModal({ open, onClose, onConfirm, isPending }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            className="relative bg-white rounded-xl shadow-xl max-w-sm w-full overflow-hidden"
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16 }}
            transition={{ type: 'spring', damping: 22, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-6 pb-4 text-center">
              <motion.div
                className="w-14 h-14 mx-auto rounded-full bg-red-50 flex items-center justify-center mb-3"
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.08, type: 'spring', damping: 16 }}
              >
                <LogOut size={22} className="text-red-500" />
              </motion.div>

              <motion.h3
                className="text-base font-bold text-zinc-900"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 }}
              >
                Sign Out
              </motion.h3>

              <motion.p
                className="text-sm text-zinc-500 mt-2 leading-relaxed"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16 }}
              >
                Are you sure you want to sign out? You will need to log in again to access your dashboard.
              </motion.p>
            </div>

            <motion.div
              className="px-5 py-4 flex items-center gap-2.5 border-t border-zinc-100"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24 }}
            >
              <button
                onClick={onClose}
                disabled={isPending}
                className="flex-1 px-4 py-2.5 text-xs font-semibold text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-lg hover:bg-zinc-100 disabled:opacity-40 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                disabled={isPending}
                className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-red-500 rounded-lg shadow-sm hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1.5"
              >
                {isPending ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Signing out…
                  </>
                ) : (
                  <>
                    <LogOut size={13} />
                    Sign Out
                  </>
                )}
              </button>
            </motion.div>

            <button
              onClick={onClose}
              className="absolute top-3 right-3 p-1.5 text-zinc-400 hover:text-zinc-600 rounded-md hover:bg-zinc-100 transition-colors"
            >
              <X size={15} />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}