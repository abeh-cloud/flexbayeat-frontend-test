"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { orderFetchEngine } from "@/features/Buyer/services/orderFetchEngine";

export default function PaymentSuccessCallbackPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const router = useRouter();
  const [state, setState] = useState<
    "verifying" | "success" | "pending" | "failed"
  >("verifying");

  useEffect(() => {
    let active = true;
    let redirectTimer: ReturnType<typeof setTimeout> | null = null;

    async function verify() {
      try {
        const res = await orderFetchEngine.checkPaymentStatus(orderNumber);
        if (!active) return;
        const target = res.orderId
          ? `/buyer/account/orders/${res.orderId}`
          : "/buyer/account/orders";

        if (res.paymentStatus === "SUCCESS" || res.verified) {
          setState("success");
          redirectTimer = setTimeout(() => router.replace(target), 1200);
        } else if (res.paymentStatus === "FAILED") {
          setState("failed");
          redirectTimer = setTimeout(() => router.replace(target), 1500);
        } else {
          setState("pending");
          redirectTimer = setTimeout(() => router.replace(target), 1800);
        }
      } catch {
        if (!active) return;
        setState("pending");
        redirectTimer = setTimeout(
          () => router.replace("/buyer/account/orders"),
          1800,
        );
      }
    }
    verify();
    return () => {
      active = false;
      if (redirectTimer) clearTimeout(redirectTimer);
    };
  }, [orderNumber, router]);

  return (
    <main className="max-w-md mx-auto px-4 py-20 text-center">
      <div className="border border-neutral-200 bg-white rounded-[2px] p-6 space-y-4">
        {state === "verifying" && (
          <>
            <Loader2
              size={32}
              className="mx-auto animate-spin text-amber-500"
            />
            <h1 className="text-lg font-black text-neutral-950">
              Verifying Payment...
            </h1>
            <p className="text-sm text-neutral-500">
              Confirming transaction status for {orderNumber}.
            </p>
          </>
        )}

        {state === "success" && (
          <>
            <CheckCircle2 size={36} className="mx-auto text-emerald-600" />
            <h1 className="text-lg font-black text-neutral-950">
              Payment Confirmed!
            </h1>
            <p className="text-sm text-neutral-600">
              Your funds for <span className="font-bold">{orderNumber}</span>{" "}
              are safely locked in Escrow. Redirecting to your order...
            </p>
          </>
        )}

        {state === "pending" && (
          <>
            <Loader2
              size={32}
              className="mx-auto animate-spin text-amber-500"
            />
            <h1 className="text-lg font-black text-neutral-950">
              Payment Processing
            </h1>
            <p className="text-sm text-neutral-600">
              Still confirming Mobile Money status for {orderNumber}. Taking you
              to your order page...
            </p>
          </>
        )}

        {state === "failed" && (
          <>
            <XCircle size={36} className="mx-auto text-red-600" />
            <h1 className="text-lg font-black text-neutral-950">
              Payment Declined
            </h1>
            <p className="text-sm text-neutral-600">
              Taking you back to your order so you can retry payment...
            </p>
          </>
        )}
      </div>
    </main>
  );
}
