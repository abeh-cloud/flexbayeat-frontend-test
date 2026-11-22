// src/features/Payment/components/ConfirmDeliveryModal.tsx
'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { usePaymentMutation } from '../hooks/usePaymentMutation';

interface ConfirmDeliveryModalProps {
  open: boolean;
  orderId: string;
  orderNumber: string;
  onSuccess: () => void;
  onClose: () => void;
}

export function ConfirmDeliveryModal({
  open,
  orderId,
  orderNumber,
  onSuccess,
  onClose,
}: ConfirmDeliveryModalProps) {
  const [notes, setNotes] = useState('Food arrived hot and fresh, confirmed received!');
  const { confirmDeliveryAsync, isConfirmingDelivery } = usePaymentMutation();

  if (!open) return null;

  const handleConfirm = async () => {
    try {
      await confirmDeliveryAsync({ orderId: orderNumber || orderId, notes });
      onSuccess();
      onClose();
    } catch {
      // toast shown in mutation
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="w-full max-w-md bg-white border border-neutral-200 shadow-xl rounded-[2px] p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600" />
            <h3 className="text-sm font-black uppercase tracking-wider text-neutral-900">
              Confirm Food Received
            </h3>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-700">
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-neutral-600 leading-relaxed">
          By confirming delivery, you verify that your meal was delivered in good order. This will{' '}
          <strong className="text-neutral-900">immediately release the held escrow funds</strong> to the restaurant and delivery rider.
        </p>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-600">
            Delivery Feedback / Notes (Optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full text-xs bg-white border border-neutral-300 rounded-[2px] p-2.5 focus:outline-hidden focus:border-neutral-950 resize-none"
            placeholder="Add note for restaurant or rider..."
          />
        </div>

        <div className="bg-emerald-50 border border-emerald-200 p-2.5 rounded-[2px] flex items-center gap-2 text-[11px] text-emerald-800">
          <ShieldCheck size={14} className="shrink-0 text-emerald-600" />
          <span>Flexbay Escrow: Funds are held until your explicit confirmation.</span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={isConfirmingDelivery}
            className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-700 text-white rounded-[2px] transition-colors disabled:opacity-50"
          >
            {isConfirmingDelivery ? 'Releasing Escrow…' : 'Confirm & Release Funds'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
