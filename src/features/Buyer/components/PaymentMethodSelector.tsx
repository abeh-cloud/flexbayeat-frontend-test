// src/features/Buyer/components/PaymentMethodSelector.tsx
'use client';
import { Banknote, Smartphone } from 'lucide-react';

export type PaymentMethod = 'MTN_MOBILE_MONEY' | 'ORANGE_MONEY' | 'COD';

const OPTIONS: {
  id: PaymentMethod;
  label: string;
  subtitle: string;
  icon: typeof Banknote;
  disabled?: boolean;
}[] = [
  {
    id: 'MTN_MOBILE_MONEY',
    label: 'MTN Mobile Money',
    subtitle: 'Instant USSD push via Fapshi · Funds protected in Escrow',
    icon: Smartphone,
  },
  {
    id: 'ORANGE_MONEY',
    label: 'Orange Money',
    subtitle: 'Instant USSD push via Fapshi · Funds protected in Escrow',
    icon: Smartphone,
  },
  {
    id: 'COD',
    label: 'Cash on Delivery',
    subtitle: 'Pay in cash when your rider arrives',
    icon: Banknote,
  },
];

interface PaymentMethodSelectorProps {
  value: PaymentMethod;
  onChange?: (method: PaymentMethod) => void;
  phone?: string;
  onPhoneChange?: (phone: string) => void;
}

export function PaymentMethodSelector({
  value,
  onChange,
  phone = '',
  onPhoneChange,
}: PaymentMethodSelectorProps) {
  const isMobileMoney =
    value === 'MTN_MOBILE_MONEY' || value === 'ORANGE_MONEY';

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const isSelected = value === option.id;
          return (
            <button
              type="button"
              key={option.id}
              disabled={option.disabled}
              onClick={() => !option.disabled && onChange?.(option.id)}
              className={`w-full text-left flex items-center gap-3 border rounded-[2px] p-3 transition-colors ${
                option.disabled
                  ? 'border-neutral-200 bg-neutral-50 opacity-60 cursor-not-allowed'
                  : isSelected
                  ? 'border-amber-500 bg-amber-50/40'
                  : 'border-neutral-200 bg-white hover:border-neutral-300'
              }`}
            >
              <div
                className={`h-4 w-4 shrink-0 rounded-full border-2 flex items-center justify-center ${
                  isSelected && !option.disabled
                    ? 'border-amber-500'
                    : 'border-neutral-300'
                }`}
              >
                {isSelected && !option.disabled && (
                  <div className="h-2 w-2 rounded-full bg-amber-500" />
                )}
              </div>

              <Icon size={16} className="text-neutral-500 shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-sm font-semibold text-neutral-800 block">
                  {option.label}
                </span>
                <span className="text-xs text-neutral-500 block">
                  {option.subtitle}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {isMobileMoney && onPhoneChange && (
        <div className="border border-neutral-200 rounded-[2px] bg-white p-3">
          <label className="block text-xs font-bold uppercase tracking-wide text-neutral-600 mb-1.5">
            {value === 'ORANGE_MONEY' ? 'Orange Money' : 'MTN MoMo'} Phone Number
          </label>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-neutral-500 bg-neutral-100 border border-neutral-200 rounded-[2px] px-2.5 py-2">
              +237
            </span>
            <input
              type="tel"
              value={phone}
              onChange={(e) =>
                onPhoneChange(e.target.value.replace(/[^\d]/g, '').slice(0, 9))
              }
              placeholder={
                value === 'ORANGE_MONEY'
                  ? '690000000 (9 digits)'
                  : '670000000 (9 digits)'
              }
              className="flex-1 px-3 py-2 text-sm border border-neutral-200 rounded-[2px] focus:outline-none focus:border-amber-500"
            />
          </div>
          <p className="mt-1.5 text-[11px] text-neutral-500">
            You will receive a USSD prompt on this phone to enter your Mobile Money PIN.
          </p>
        </div>
      )}
    </div>
  );
}