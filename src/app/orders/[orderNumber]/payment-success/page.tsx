// src/app/orders/[orderNumber]/payment-success/page.tsx
'use client';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, ShieldCheck, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { usePaymentStatusQuery, EscrowStatusBadge } from '@/features/Payment';

export default function PaymentSuccessPage() {
  const params = useParams();
  const orderNumber = (params?.orderNumber as string) || '';

  const { isLoading, isFailed } = usePaymentStatusQuery(orderNumber);

  return (
    <main className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-white border border-neutral-200 rounded-[2px] shadow-sm p-8 text-center space-y-6">
        {isLoading ? (
          <div className="py-12 space-y-4">
            <Loader2 size={36} className="mx-auto text-amber-500 animate-spin" />
            <p className="text-sm font-semibold text-neutral-700">Verifying payment status…</p>
            <p className="text-xs text-neutral-400">Reconciling with Mobile Money gateway</p>
          </div>
        ) : isFailed ? (
          <div className="space-y-4">
            <div className="h-16 w-16 mx-auto rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
              <AlertCircle size={36} />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-black text-neutral-900 tracking-tight">Payment Verification Failed</h1>
              <p className="text-xs text-neutral-500">
                Order <span className="font-mono font-bold text-neutral-800">{orderNumber}</span> could not be verified automatically.
              </p>
            </div>
            <div className="pt-2">
              <Link
                href={`/buyer/account/orders/${orderNumber}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wide bg-neutral-950 text-white rounded-[2px] hover:bg-neutral-800 transition-colors"
              >
                <span>View Order & Retry Payment</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Success Icon */}
            <div className="h-18 w-18 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 animate-in zoom-in-75">
              <CheckCircle2 size={40} />
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/70 px-2.5 py-1 rounded-[2px]">
                Payment Confirmed
              </span>
              <h1 className="text-2xl font-black text-neutral-950 tracking-tight">
                Thank You for Your Order!
              </h1>
              <p className="text-xs text-neutral-500">
                Order number <span className="font-mono font-bold text-neutral-800">{orderNumber}</span> has been confirmed and routed to the kitchen.
              </p>
            </div>

            {/* Escrow banner */}
            <div className="bg-amber-50/70 border border-amber-200/80 p-4 rounded-[2px] text-left space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                  <ShieldCheck size={14} className="text-emerald-600" />
                  <span>Escrow Safe Lock Active</span>
                </div>
                <EscrowStatusBadge status="HELD" size="sm" />
              </div>
              <p className="text-[11px] text-amber-800/90 leading-relaxed">
                Your payment is currently held safely in Flexbay Escrow. Funds are only disbursed to the restaurant and delivery rider after you confirm receipt.
              </p>
            </div>

            {/* Action */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href={`/buyer/account/orders/${orderNumber}`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-xs font-bold uppercase tracking-wide bg-neutral-950 text-white rounded-[2px] hover:bg-neutral-800 transition-colors shadow-xs"
              >
                <span>Track Your Order</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                href="/restaurants"
                className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-3 text-xs font-semibold text-neutral-600 hover:text-neutral-900 transition-colors"
              >
                Continue Browsing
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
