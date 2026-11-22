// src/features/Payment/components/DigitalReceiptDrawer.tsx
'use client';
import { Receipt, ShieldCheck, X, Calendar, CreditCard, Hash } from 'lucide-react';
import { usePaymentReceiptQuery } from '../hooks/usePaymentReceiptQuery';
import { EscrowStatusBadge } from './EscrowStatusBadge';

interface DigitalReceiptDrawerProps {
  open: boolean;
  orderId: string;
  orderNumber: string;
  onClose: () => void;
}

export function DigitalReceiptDrawer({
  open,
  orderId,
  orderNumber,
  onClose,
}: DigitalReceiptDrawerProps) {
  const { data: record, isLoading, isError } = usePaymentReceiptQuery(orderNumber || orderId, open);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white border border-neutral-200 shadow-xl rounded-[2px] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100 bg-neutral-50/70">
          <div className="flex items-center gap-2 text-neutral-900">
            <Receipt size={16} className="text-amber-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider">Digital Payment Receipt</h3>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-700">
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {isLoading ? (
            <div className="py-8 text-center text-xs text-neutral-400 space-y-2">
              <div className="h-4 w-32 bg-neutral-100 animate-pulse mx-auto rounded-[2px]" />
              <div className="h-3 w-48 bg-neutral-100 animate-pulse mx-auto rounded-[2px]" />
            </div>
          ) : isError || !record ? (
            <div className="py-6 text-center text-xs text-neutral-500">
              Receipt information is not yet available for this order.
            </div>
          ) : (
            <>
              {/* Top summary */}
              <div className="border-b border-neutral-100 pb-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    Order Number
                  </span>
                  <p className="font-mono text-sm font-bold text-neutral-900">
                    {record.orderNumber || orderNumber}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    Escrow Protection
                  </span>
                  <div>
                    <EscrowStatusBadge status={record.escrow?.status} size="sm" />
                  </div>
                </div>
              </div>

              {/* Rows */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between py-1 border-b border-neutral-50">
                  <span className="text-neutral-500 flex items-center gap-1.5">
                    <CreditCard size={13} className="text-neutral-400" />
                    Payment Method
                  </span>
                  <span className="font-bold text-neutral-800">
                    {record.payment?.method || 'Mobile Money'}
                  </span>
                </div>

                {record.payment?.gatewayTransactionId && (
                  <div className="flex items-center justify-between py-1 border-b border-neutral-50">
                    <span className="text-neutral-500 flex items-center gap-1.5">
                      <Hash size={13} className="text-neutral-400" />
                      Gateway Transaction Ref
                    </span>
                    <span className="font-mono text-[11px] text-neutral-700">
                      {record.payment.gatewayTransactionId}
                    </span>
                  </div>
                )}

                {record.payment?.confirmedAt && (
                  <div className="flex items-center justify-between py-1 border-b border-neutral-50">
                    <span className="text-neutral-500 flex items-center gap-1.5">
                      <Calendar size={13} className="text-neutral-400" />
                      Paid At
                    </span>
                    <span className="text-neutral-700">
                      {new Date(record.payment.confirmedAt).toLocaleString()}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 text-sm font-black text-neutral-950 border-t border-neutral-200">
                  <span>Amount Paid</span>
                  <span className="tabular-nums">
                    {Number(record.amount).toLocaleString('fr-FR')} XAF
                  </span>
                </div>
              </div>

              {/* Escrow Details */}
              <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-[2px] space-y-1">
                <div className="flex items-center gap-1 text-[11px] font-bold text-neutral-800">
                  <ShieldCheck size={13} className="text-emerald-600" />
                  <span>Escrow Safe Lock</span>
                </div>
                <p className="text-[11px] text-neutral-500 leading-relaxed">
                  Funds for this order are held in Flexbay Escrow. If there is any discrepancy or missing item, you can contact support before delivery confirmation for a full or partial refund.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-neutral-100 bg-neutral-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider bg-neutral-900 text-white rounded-[2px] hover:bg-neutral-800 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
