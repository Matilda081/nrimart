"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

function PaymentCallbackContent() {
  const searchParams = useSearchParams();

  const [message, setMessage] = useState("Verifying your payment...");
  const [paymentStatus, setPaymentStatus] = useState<
    "loading" | "success" | "failed"
  >("loading");

  const hasVerified = useRef(false);

  const transactionId = searchParams.get("transaction_id");
  const txRef = searchParams.get("tx_ref");
  const status = searchParams.get("status");

  useEffect(() => {
    if (hasVerified.current) return;

    hasVerified.current = true;

    async function verifyPayment() {
      // 1. CHECK FLUTTERWAVE RESPONSE
      if (status !== "successful") {
        setMessage(
          "Your payment was not completed. You can return to your account and try again."
        );
        setPaymentStatus("failed");
        return;
      }

      // 2. CHECK TRANSACTION DETAILS
      if (!transactionId || !txRef) {
        setMessage(
          "Payment details are missing. Please contact NriMart support."
        );
        setPaymentStatus("failed");
        return;
      }

      try {
        // 3. SEND DETAILS TO OUR VERIFICATION API
        const response = await fetch("/api/payments/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            transactionId,
            txRef,
          }),
        });

        const result = await response.json();

        // 4. CHECK VERIFICATION RESULT
        if (!response.ok) {
          setMessage(
            result.message || "We could not verify your payment."
          );
          setPaymentStatus("failed");
          return;
        }

        // 5. PAYMENT SUCCESSFUL
        setMessage(
          "Your payment was successful! Your order has been confirmed."
        );
        setPaymentStatus("success");
      } catch (error) {
        console.error("PAYMENT CALLBACK ERROR:", error);

        setMessage(
          "We could not verify your payment right now. Please contact support before trying to pay again."
        );
        setPaymentStatus("failed");
      }
    }

    verifyPayment();
  }, [transactionId, txRef, status]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
        {paymentStatus === "loading" && (
          <div className="mx-auto mb-5 h-12 w-12 animate-spin rounded-full border-4 border-green-200 border-t-green-700" />
        )}

        {paymentStatus === "success" && (
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700">
            ✓
          </div>
        )}

        {paymentStatus === "failed" && (
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-3xl text-red-600">
            !
          </div>
        )}

        <h1 className="mb-3 text-2xl font-bold text-gray-900">
          {paymentStatus === "loading"
            ? "Verifying Payment"
            : paymentStatus === "success"
              ? "Payment Successful"
              : "Payment Not Confirmed"}
        </h1>

        <p className="text-gray-600">{message}</p>

        {paymentStatus === "success" && (
          <a
            href="/"
            className="mt-6 inline-block rounded-lg bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800"
          >
            Continue Shopping
          </a>
        )}

        {paymentStatus === "failed" && (
          <a
            href="/"
            className="mt-6 inline-block rounded-lg bg-gray-800 px-6 py-3 font-semibold text-white hover:bg-gray-900"
          >
            Return to NriMart
          </a>
        )}
      </div>
    </main>
  );
}

export default function PaymentCallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          <p>Loading payment details...</p>
        </main>
      }
    >
      <PaymentCallbackContent />
    </Suspense>
  );
}