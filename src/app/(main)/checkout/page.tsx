// src/app/(main)/checkout/page.tsx
'use client';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, PhoneCall, ShoppingBag, AlertCircle, X, ShieldCheck } from 'lucide-react';
import { useCartQuery } from '@/features/Buyer/hooks/useCartQuery';
import { useVendorsQuery } from '@/features/Buyer/hooks/useVendorsQuery';
import { useAddressesQuery } from '@/features/Addresses/hooks/useAddressesQuery';
import { useOrderMutation } from '@/features/Buyer/hooks/useOrderMutation';
import { orderFetchEngine } from '@/features/Buyer/services/orderFetchEngine';
import { CheckoutAddressSelector } from '@/features/Buyer/components/CheckoutAddressSelector';
import {
  PaymentMethod,
  PaymentMethodSelector,
} from '@/features/Buyer/components/PaymentMethodSelector';
import { CartSummary } from '@/features/Buyer/components/CartSummary';
import { getSocket } from '@/lib/socket';
import { toast } from 'sonner';

export default function CheckoutPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { cart, isCartEmpty, isLoadingCart } = useCartQuery();
  const { vendors } = useVendorsQuery();
  const { addresses, hasAddresses, isLoadingAddresses } = useAddressesQuery();
  const {
    checkoutAsync,
    isCheckingOut,
    initiatePaymentAsync,
    isInitiatingPayment,
  } = useOrderMutation();

  const [userSelectedAddressId, setSelectedAddressId] = useState<string | null>(
    null,
  );
  const selectedAddressId =
    userSelectedAddressId ??
    addresses.find((a) => a.isDefault)?.id ??
    addresses[0]?.id ??
    null;
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('MTN_MOBILE_MONEY');
  const [payerPhone, setPayerPhone] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [showPromoInput, setShowPromoInput] = useState(false);

  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const [awaitingPayment, setAwaitingPayment] = useState<{
    orderId: string;
    orderNumber: string;
    chargedAmount: number;
    message: string;
    isRedirecting?: boolean;
  } | null>(null);

  // Listen via WebSocket + 4s polling fallback while awaiting Mobile Money PIN confirmation
  useEffect(() => {
    if (!awaitingPayment) return;

    const socket = getSocket();
    const targetOrderId = awaitingPayment.orderId;
    const targetOrderNumber = awaitingPayment.orderNumber;

    const onPaymentSuccess = (data: { orderId?: string; orderNumber?: string }) => {
      if (
        data?.orderId === targetOrderId ||
        data?.orderNumber === targetOrderNumber
      ) {
        toast.success('Payment confirmed! Your order is locked in escrow.');
        setAwaitingPayment(null);
        router.push(`/buyer/account/orders/${targetOrderId}`);
      }
    };

    const onPaymentFailed = (data: {
      orderId?: string;
      orderNumber?: string;
      reason?: string;
    }) => {
      if (
        data?.orderId === targetOrderId ||
        data?.orderNumber === targetOrderNumber
      ) {
        toast.error('Payment failed', {
          description: data.reason || 'You can retry payment from your order page.',
        });
        setAwaitingPayment(null);
        router.push(`/buyer/account/orders/${targetOrderId}`);
      }
    };

    socket.on('paymentSuccess', onPaymentSuccess);
    socket.on('paymentFailed', onPaymentFailed);

    const pollInterval = setInterval(async () => {
      try {
        const statusRes = await orderFetchEngine.checkPaymentStatus(
          targetOrderNumber,
        );
        if (statusRes.paymentStatus === 'SUCCESS' || statusRes.verified) {
          clearInterval(pollInterval);
          toast.success('Payment confirmed!');
          setAwaitingPayment(null);
          router.push(`/buyer/account/orders/${targetOrderId}`);
        } else if (statusRes.paymentStatus === 'FAILED') {
          clearInterval(pollInterval);
          toast.error('Payment failed or declined.');
          setAwaitingPayment(null);
          router.push(`/buyer/account/orders/${targetOrderId}`);
        }
      } catch {
        // Keep polling quietly
      }
    }, 4000);

    return () => {
      clearInterval(pollInterval);
      socket.off('paymentSuccess', onPaymentSuccess);
      socket.off('paymentFailed', onPaymentFailed);
    };
  }, [awaitingPayment, router]);

  const vendor = cart ? vendors.find((v) => v.id === cart.vendorProfileId) : null;
  const isMobileMoney =
    paymentMethod === 'MTN_MOBILE_MONEY' || paymentMethod === 'ORANGE_MONEY';

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) return;
    if (isMobileMoney && payerPhone.trim().length < 9) {
      toast.error('Enter a valid 9-digit Cameroon Mobile Money number');
      return;
    }

    try {
      setCheckoutError(null);
      const createdOrder = await checkoutAsync({
        deliveryAddressId: selectedAddressId,
        promoCode: promoCode.trim() || undefined,
        specialInstructions: specialInstructions.trim() || undefined,
        paymentMethod: isMobileMoney ? paymentMethod : undefined,
      });

      if (!isMobileMoney) {
        router.push(`/buyer/account/orders/${createdOrder.id}`);
        return;
      }

      try {
        const payRes = await initiatePaymentAsync({
          orderId: createdOrder.orderNumber,
          phone: payerPhone.trim(),
          method: paymentMethod,
          channel: 'FAPSHI',
          locale: 'en',
        });

        const fallbackRedirectUrl = payRes.paymentUrl || payRes.paymentLink;

        // Option 2 (Fallback): Direct USSD push failed -> automatically redirect user to Fapshi (no manual link)
        if (!payRes.directPay && fallbackRedirectUrl) {
          setAwaitingPayment({
            orderId: createdOrder.id,
            orderNumber: createdOrder.orderNumber,
            chargedAmount: payRes.chargedAmount,
            message: 'Redirecting you automatically to complete your payment...',
            isRedirecting: true,
          });
          window.location.assign(fallbackRedirectUrl);
          return;
        }

        // Option 1 (Primary): USSD push sent directly to customer's phone
        setAwaitingPayment({
          orderId: createdOrder.id,
          orderNumber: createdOrder.orderNumber,
          chargedAmount: payRes.chargedAmount,
          message: payRes.message,
          isRedirecting: false,
        });
      } catch {
        // Order was created; redirect to order detail so buyer can retry payment
        router.push(`/buyer/account/orders/${createdOrder.id}`);
      }
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Checkout failed. Please try again.');
    }
  };

  if (awaitingPayment) {
    return (
      <main className="max-w-lg mx-auto px-4 py-16">
        <div className="border border-amber-200 bg-white rounded-[2px] p-6 text-center space-y-4 shadow-sm">
          <div className="mx-auto h-12 w-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
            {awaitingPayment.isRedirecting ? (
              <Loader2 size={22} className="animate-spin" />
            ) : (
              <PhoneCall size={22} />
            )}
          </div>
          <h1 className="text-lg font-black text-neutral-950">
            {awaitingPayment.isRedirecting
              ? 'Redirecting to Secure Payment...'
              : 'Authorize Mobile Money Payment'}
          </h1>
          <p className="text-sm text-neutral-600">{awaitingPayment.message}</p>
          <p className="text-base font-black text-neutral-950">
            Amount: {awaitingPayment.chargedAmount.toLocaleString()} XAF
          </p>

          <div className="flex items-center justify-center gap-2 text-xs text-neutral-500 pt-2">
            <Loader2 size={14} className="animate-spin text-amber-500" />
            <span>
              {awaitingPayment.isRedirecting
                ? 'Opening secure Mobile Money checkout automatically...'
                : 'Waiting for Mobile Money PIN confirmation on your phone...'}
            </span>
          </div>

          {!awaitingPayment.isRedirecting && (
            <div className="pt-3 border-t border-neutral-100">
              <Link
                href={`/buyer/account/orders/${awaitingPayment.orderId}`}
                className="text-xs font-semibold text-neutral-600 hover:text-neutral-900 underline"
              >
                View order details & status
              </Link>
            </div>
          )}
        </div>
      </main>
    );
  }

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

  const isBusy = isCheckingOut || isInitiatingPayment;
  const canPlaceOrder =
    !!selectedAddressId &&
    hasAddresses &&
    !isBusy &&
    (!isMobileMoney || payerPhone.trim().length === 9);

  const methodLabel =
    paymentMethod === 'MTN_MOBILE_MONEY'
      ? 'Pay with MTN MoMo'
      : paymentMethod === 'ORANGE_MONEY'
      ? 'Pay with Orange Money'
      : 'Place order · Cash on Delivery';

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
              onSelect={setSelectedAddressId}
            />
          </section>

          <section>
            <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-700 mb-3">
              Payment method
            </h2>
            <PaymentMethodSelector
              value={paymentMethod}
              onChange={setPaymentMethod}
              phone={payerPhone}
              onPhoneChange={setPayerPhone}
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
            {isBusy ? 'Processing...' : methodLabel}
          </button>

          <div className="text-[11px] text-neutral-500 flex items-center justify-center gap-1.5 pt-1">
            <ShieldCheck size={13} className="text-emerald-600 shrink-0" />
            <span>Escrow Protected: Funds locked until order delivery</span>
          </div>
        </div>
      </div>

    </main>
  );
}
