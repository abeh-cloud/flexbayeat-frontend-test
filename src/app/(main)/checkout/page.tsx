// src/app/(main)/checkout/page.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { ShoppingBag, AlertCircle, X, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useCartQuery } from '@/features/Buyer/hooks/useCartQuery';
import { useVendorsQuery } from '@/features/Buyer/hooks/useVendorsQuery';
import { useAddressesQuery } from '@/features/Addresses/hooks/useAddressesQuery';
import { useOrderMutation } from '@/features/Buyer/hooks/useOrderMutation';
import { useProfileQuery } from '@/features/Auth/hooks/useProfileQuery';
import { CheckoutAddressSelector } from '@/features/Buyer/components/CheckoutAddressSelector';
import { CartSummary } from '@/features/Buyer/components/CartSummary';
import {
  PaymentMethodSelector,
  UssdPushModal,
  usePaymentMutation,
  PaymentMethod,
} from '@/features/Payment';

export default function CheckoutPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { cart, isCartEmpty, isLoadingCart } = useCartQuery();
  const { vendors } = useVendorsQuery();
  const { addresses, hasAddresses, isLoadingAddresses } = useAddressesQuery();
  const { user } = useProfileQuery();
  const { checkoutAsync, isCheckingOut } = useOrderMutation();
  const { initiatePaymentAsync, isInitiating } = usePaymentMutation();

  const defaultAddressId = addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? null;
  const [userSelectedAddressId, setUserSelectedAddressId] = useState<string | null>(null);
  const selectedAddressId = userSelectedAddressId ?? defaultAddressId;

  const defaultPhone = user?.phone ? user.phone.replace('+237', '').replace(/\s+/g, '').trim().slice(0, 9) : '';
  const [userPhone, setUserPhone] = useState<string | null>(null);
  const paymentPhone = userPhone ?? defaultPhone;

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('MTN_MOBILE_MONEY');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [showPromoInput, setShowPromoInput] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Active USSD Push Modal State
  const [activePaymentOrder, setActivePaymentOrder] = useState<{
    orderId: string;
    orderNumber: string;
    amount: number;
    phone: string;
    paymentUrl?: string;
  } | null>(null);

  const vendor = cart ? vendors.find((v) => v.id === cart.vendorProfileId) : null;

  const validatePayment = (): boolean => {
    setPhoneError(null);
    if (paymentMethod === 'MTN_MOBILE_MONEY' || paymentMethod === 'ORANGE_MONEY') {
      const cleanPhone = paymentPhone.trim();
      if (!cleanPhone) {
        setPhoneError('Please enter your mobile money phone number.');
        return false;
      }
      if (cleanPhone.length !== 9 || !cleanPhone.startsWith('6')) {
        setPhoneError('Enter a valid 9-digit Cameroon phone number (e.g. 670000000).');
        return false;
      }
    }
    return true;
  };

  const handlePlaceOrder = async () => {
    setCheckoutError(null);
    if (!selectedAddressId) {
      const msg = 'Please select or add a delivery address to place your order.';
      setCheckoutError(msg);
      toast.error('Delivery address required', { description: msg });
      return;
    }

    if (!validatePayment()) {
      return;
    }

    try {
      const createdOrder = await checkoutAsync({
        deliveryAddressId: selectedAddressId,
        promoCode: promoCode.trim() || undefined,
        specialInstructions: specialInstructions.trim() || undefined,
      });

      const orderIdentifier = createdOrder?.orderNumber || createdOrder?.id;
      const orderTotal = Number(createdOrder?.total || cart?.total || 0);

      // Cash on Delivery is disabled - mobile money only
      try {
        const initRes = await initiatePaymentAsync({
          orderId: orderIdentifier,
          phone: paymentPhone.trim(),
          method: paymentMethod,
          channel: 'FAPSHI',
          locale: 'fr',
        });

        // Open USSD prompt modal
        setActivePaymentOrder({
          orderId: createdOrder?.id || orderIdentifier,
          orderNumber: orderIdentifier,
          amount: orderTotal,
          phone: paymentPhone.trim(),
          paymentUrl: initRes.paymentUrl,
        });
      } catch (payErr: unknown) {
        // Do not redirect on payment initiation failure; keep user on checkout to correct/retry
        const msg = payErr instanceof Error ? payErr.message : 'Payment prompt could not be sent. Please check your phone number and try again.';
        setCheckoutError(msg);
        toast.error('Payment initiation failed', { description: msg });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Checkout failed. Please review your cart and try again.';
      setCheckoutError(msg);
    }
  };

  if (isLoadingCart || isLoadingAddresses) {
    return (
      <main className="max-w-6xl mx-auto px-4 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            <div className="h-40 bg-neutral-100 animate-pulse rounded-[2px]" />
            <div className="h-32 bg-neutral-100 animate-pulse rounded-[2px]" />
          </div>
          <div className="h-48 bg-neutral-100 animate-pulse rounded-[2px]" />
        </div>
      </main>
    );
  }

  if (!cart || isCartEmpty) {
    return (
      <main className="max-w-3xl mx-auto px-4 lg:px-8 py-16 text-center">
        <ShoppingBag size={32} className="mx-auto text-neutral-300" />
        <p className="mt-3 text-sm text-neutral-500">Your cart is empty.</p>
        <Link
          href="/restaurants"
          className="inline-block mt-4 px-4 py-2 text-sm font-bold uppercase tracking-wide bg-neutral-950 text-white rounded-[2px] hover:bg-neutral-800 transition-colors"
        >
          Browse restaurants
        </Link>
      </main>
    );
  }

  const isProcessing = isCheckingOut || isInitiating;
  const canPlaceOrder = !!selectedAddressId && hasAddresses && !isProcessing;

  const paymentBtnLabel = () => {
    if (isProcessing) return 'Processing order…';
    if (paymentMethod === 'MTN_MOBILE_MONEY') return 'Pay with MTN Mobile Money';
    if (paymentMethod === 'ORANGE_MONEY') return 'Pay with Orange Money';
    return 'Pay Now';
  };

  return (
    <main className="max-w-6xl mx-auto px-4 lg:px-8 py-8">
      <h1 className="text-2xl font-black tracking-tight text-neutral-950">Checkout</h1>
      {vendor && (
        <p className="mt-1 text-sm text-neutral-500">Ordering from {vendor.businessName}</p>
      )}

      <div className="mt-6 grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-700 mb-3">
              Delivery address
            </h2>
            <CheckoutAddressSelector
              addresses={addresses}
              selectedId={selectedAddressId}
              onSelect={setUserSelectedAddressId}
            />
          </section>

          <section>
            <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-700 mb-3">
              Payment method
            </h2>
            <PaymentMethodSelector
              selectedMethod={paymentMethod}
              onSelectMethod={(m) => {
                setPaymentMethod(m);
                setPhoneError(null);
              }}
              phone={paymentPhone}
              onPhoneChange={(p) => {
                setUserPhone(p);
                setPhoneError(null);
              }}
              phoneError={phoneError}
            />
          </section>

          <section>
            <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-700 mb-3">
              Delivery instructions
            </h2>
            <textarea
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="Leave at the front gate and ring the bell, etc. (optional)"
              rows={3}
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-[2px] focus:outline-hidden focus:border-amber-500 transition-colors resize-none"
            />
          </section>

          <section>
            {showPromoInput ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="Promo code"
                  className="flex-1 px-3 py-2 text-sm border border-neutral-200 rounded-[2px] focus:outline-hidden focus:border-amber-500 transition-colors"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowPromoInput(true)}
                className="text-xs font-semibold text-amber-600 hover:text-amber-700 transition-colors"
              >
                Have a promo code?
              </button>
            )}
          </section>
        </div>

        <div className="lg:sticky lg:top-24 space-y-4">
          <CartSummary cart={cart} />

          {checkoutError && (
            <div className="flex items-start gap-2.5 p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-medium rounded-[2px]">
              <AlertCircle size={15} className="text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-red-800">Checkout error</p>
                <p className="mt-0.5 text-red-600 leading-relaxed">{checkoutError}</p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutError(null)}
                className="text-red-400 hover:text-red-600"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {!hasAddresses && (
            <p className="text-xs text-neutral-500 text-center">
              Add a delivery address to continue.
            </p>
          )}

          <button
            onClick={handlePlaceOrder}
            disabled={!canPlaceOrder}
            className="w-full py-3 text-sm font-bold uppercase tracking-wide bg-neutral-950 text-white rounded-[2px] hover:bg-neutral-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {paymentBtnLabel()}
          </button>

          <div className="text-[11px] text-neutral-500 flex items-center justify-center gap-1.5 pt-1">
            <ShieldCheck size={13} className="text-emerald-600 shrink-0" />
            <span>Escrow Protected: Funds locked until order delivery</span>
          </div>
        </div>
      </div>

      {/* USSD PIN Push Modal */}
      {activePaymentOrder && (
        <UssdPushModal
          open={!!activePaymentOrder}
          orderId={activePaymentOrder.orderId}
          orderNumber={activePaymentOrder.orderNumber}
          amount={activePaymentOrder.amount}
          phone={activePaymentOrder.phone}
          paymentUrl={activePaymentOrder.paymentUrl}
          onSuccess={({ orderId, orderNumber }) => {
            queryClient.invalidateQueries({ queryKey: ['cart'] });
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            toast.success('Order placed & payment confirmed!', { duration: 4000 });
            router.push(`/buyer/account/orders/${orderNumber || orderId}`);
          }}
          onClose={() => {
            // Keep customer on checkout if payment was not confirmed
            setActivePaymentOrder(null);
          }}
        />
      )}
    </main>
  );
}
