// src/features/Payment/components/EscrowStatusBadge.tsx
'use client';
import { ShieldCheck, Lock, RotateCcw, AlertTriangle, AlertCircle } from 'lucide-react';
import { EscrowStatus } from '../types/payment.types';

interface EscrowStatusBadgeProps {
  status?: EscrowStatus | string | null;
  size?: 'sm' | 'md';
  showDetails?: boolean;
}

export function EscrowStatusBadge({ status, size = 'md', showDetails = false }: EscrowStatusBadgeProps) {
  const normStatus = (status || 'HELD').toUpperCase() as EscrowStatus;

  switch (normStatus) {
    case 'HELD':
      return (
        <div className="inline-flex items-center gap-1.5 border border-amber-300 bg-amber-50 text-amber-800 px-2 py-0.5 rounded-[2px]">
          <Lock size={size === 'sm' ? 11 : 13} className="text-amber-600 shrink-0" />
          <span className={`${size === 'sm' ? 'text-[10px]' : 'text-xs'} font-bold tracking-wide uppercase`}>
            Secured in Escrow
          </span>
          {showDetails && (
            <span className="text-[10px] text-amber-700 hidden sm:inline">
              (Held until delivery confirmation)
            </span>
          )}
        </div>
      );

    case 'RELEASED':
      return (
        <div className="inline-flex items-center gap-1.5 border border-emerald-300 bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-[2px]">
          <ShieldCheck size={size === 'sm' ? 11 : 13} className="text-emerald-600 shrink-0" />
          <span className={`${size === 'sm' ? 'text-[10px]' : 'text-xs'} font-bold tracking-wide uppercase`}>
            Escrow Released
          </span>
          {showDetails && (
            <span className="text-[10px] text-emerald-700 hidden sm:inline">
              (Disbursed to vendor & rider)
            </span>
          )}
        </div>
      );

    case 'REFUNDED':
      return (
        <div className="inline-flex items-center gap-1.5 border border-blue-300 bg-blue-50 text-blue-800 px-2 py-0.5 rounded-[2px]">
          <RotateCcw size={size === 'sm' ? 11 : 13} className="text-blue-600 shrink-0" />
          <span className={`${size === 'sm' ? 'text-[10px]' : 'text-xs'} font-bold tracking-wide uppercase`}>
            Refunded to Buyer
          </span>
        </div>
      );

    case 'FROZEN':
    case 'DISPUTED':
      return (
        <div className="inline-flex items-center gap-1.5 border border-red-300 bg-red-50 text-red-800 px-2 py-0.5 rounded-[2px]">
          <AlertTriangle size={size === 'sm' ? 11 : 13} className="text-red-600 shrink-0" />
          <span className={`${size === 'sm' ? 'text-[10px]' : 'text-xs'} font-bold tracking-wide uppercase`}>
            Escrow Frozen / Disputed
          </span>
        </div>
      );

    default:
      return (
        <div className="inline-flex items-center gap-1.5 border border-neutral-300 bg-neutral-50 text-neutral-700 px-2 py-0.5 rounded-[2px]">
          <AlertCircle size={size === 'sm' ? 11 : 13} className="text-neutral-500 shrink-0" />
          <span className={`${size === 'sm' ? 'text-[10px]' : 'text-xs'} font-bold tracking-wide uppercase`}>
            {normStatus}
          </span>
        </div>
      );
  }
}
