// src/features/Payment/components/PaymentMethodSelector.tsx
'use client';
import Image from 'next/image';
import { Info } from 'lucide-react';
import { PaymentMethod } from '../types/payment.types';

export interface PaymentMethodOption {
  id: PaymentMethod;
  label: string;
  logoSrc: string;
  placeholder?: string;
}

const PAYMENT_OPTIONS: PaymentMethodOption[] = [
  {
    id: 'MTN_MOBILE_MONEY',
    label: 'MTN Mobile Money',
    logoSrc: '/images/payments/mtn-momo.svg',
    placeholder: '670000000',
  },
  {
    id: 'ORANGE_MONEY',
    label: 'Orange Money',
    logoSrc: '/images/payments/orange-money.svg',
    placeholder: '690000000',
  },
  // {
  //   id: 'CASH_ON_DELIVERY',
  //   label: 'Cash on Delivery',
  //   description: 'Pay cash directly to the rider upon food arrival',
  // },
];

interface PaymentMethodSelectorProps {
  selectedMethod: PaymentMethod;
  onSelectMethod: (method: PaymentMethod) => void;
  phone: string;
  onPhoneChange: (phone: string) => void;
  phoneError?: string | null;
}

export function PaymentMethodSelector({
  selectedMethod,
  onSelectMethod,
  phone,
  onPhoneChange,
  phoneError,
}: PaymentMethodSelectorProps) {
  const isMoMoSelected = selectedMethod === 'MTN_MOBILE_MONEY' || selectedMethod === 'ORANGE_MONEY';
  const currentOption = PAYMENT_OPTIONS.find((o) => o.id === selectedMethod);

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        {PAYMENT_OPTIONS.map((option) => {
          const isSelected = selectedMethod === option.id;

          return (
            <div
              key={option.id}
              onClick={() => onSelectMethod(option.id)}
              className={`border rounded-[2px] p-3.5 cursor-pointer transition-all ${
                isSelected
                  ? 'border-amber-500 bg-amber-50/20 shadow-xs'
                  : 'border-neutral-200 bg-white hover:border-neutral-300'
              }`}
            >
              <div className="flex items-center gap-3.5">
                {/* Radio selection circle */}
                <div
                  className={`h-4 w-4 shrink-0 rounded-full border-2 flex items-center justify-center transition-colors ${
                    isSelected ? 'border-amber-500' : 'border-neutral-300'
                  }`}
                >
                  {isSelected && <div className="h-2 w-2 rounded-full bg-amber-500" />}
                </div>

                {/* Actual Brand Logo */}
                <div className="h-8 w-24 shrink-0 relative flex items-center justify-start">
                  <Image
                    src={option.logoSrc}
                    alt={option.label}
                    fill
                    className="object-contain object-left"
                    sizes="96px"
                  />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-bold text-neutral-900 tracking-tight">
                    {option.label}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Phone number field for Mobile Money */}
      {isMoMoSelected && (
        <div className="bg-neutral-50 border border-neutral-200 p-4 rounded-[2px] space-y-2 animate-in fade-in-50 duration-200">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-700">
              {selectedMethod === 'MTN_MOBILE_MONEY' ? 'MTN' : 'Orange'} Mobile Number
            </label>
            <span className="text-[11px] text-neutral-400">9-digit Cameroon phone</span>
          </div>

          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span className="text-xs font-semibold text-neutral-500">+237</span>
            </div>
            <input
              type="tel"
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value.replace(/[^0-9]/g, '').slice(0, 9))}
              placeholder={currentOption?.placeholder || '670000000'}
              className={`w-full pl-13 pr-3 py-2 text-sm bg-white border rounded-[2px] focus:outline-hidden focus:ring-1 transition-colors tabular-nums font-mono ${
                phoneError
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                  : 'border-neutral-300 focus:border-neutral-950 focus:ring-neutral-950'
              }`}
            />
          </div>

          {phoneError && (
            <p className="text-xs text-red-600 font-medium flex items-center gap-1 mt-1">
              <Info size={12} className="shrink-0" />
              {phoneError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
