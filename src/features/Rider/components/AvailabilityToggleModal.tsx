// src/features/Rider/components/AvailabilityToggleModal.tsx
'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Bike, Power, PowerOff } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  currentStatus: 'ACTIVE' | 'INACTIVE' | string;
  isPending: boolean;
}

export function AvailabilityToggleModal({
  open,
  onClose,
  onConfirm,
  currentStatus,
  isPending,
}: Props) {
  const isActive = currentStatus === 'ACTIVE';
  const heading = isActive ? 'Go Inactive' : 'Go Active';
  const description = isActive
    ? 'You will stop receiving new delivery assignments. Your current deliveries will still need to be completed.'
    : 'You will become available to receive delivery assignments. Riders near you can see you are online.';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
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
            {/* Header with icon */}
            <div className="px-5 pt-6 pb-4 text-center">
              <motion.div
                className="w-14 h-14 mx-auto rounded-full flex items-center justify-center mb-3"
                style={{
                  backgroundColor: isActive ? '#fef2f2' : '#ecfdf5',
                }}
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.08, type: 'spring', damping: 16 }}
              >
                {isActive ? (
                  <PowerOff size={22} className="text-red-500" />
                ) : (
                  <Power size={22} className="text-emerald-500" />
                )}
              </motion.div>

              <motion.h3
                className="text-base font-bold text-zinc-900"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 }}
              >
                {heading}
              </motion.h3>

              <motion.p
                className="text-sm text-zinc-500 mt-2 leading-relaxed"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16 }}
              >
                {description}
              </motion.p>
            </div>

            {/* Status indicator */}
            <motion.div
              className="mx-5 px-4 py-3 bg-zinc-50 rounded-lg flex items-center justify-between"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center gap-2">
                <Bike size={14} className="text-zinc-400" />
                <span className="text-xs font-medium text-zinc-600">Current status</span>
              </div>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-zinc-200 text-zinc-600'
                }`}
              >
                {isActive ? 'Active' : 'Inactive'}
              </span>
            </motion.div>

            {/* Footer actions */}
            <motion.div
              className="px-5 py-4 flex items-center gap-2.5"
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
                className={`flex-1 px-4 py-2.5 text-xs font-semibold text-white rounded-lg shadow-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1.5 ${
                  isActive
                    ? 'bg-red-500 hover:bg-red-600'
                    : 'bg-emerald-500 hover:bg-emerald-600'
                }`}
              >
                {isPending ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    {isActive ? 'Going inactive…' : 'Going active…'}
                  </>
                ) : (
                  <>
                    {isActive ? <PowerOff size={13} /> : <Power size={13} />}
                    {isActive ? 'Go Inactive' : 'Go Active'}
                  </>
                )}
              </button>
            </motion.div>

            {/* Close button */}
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