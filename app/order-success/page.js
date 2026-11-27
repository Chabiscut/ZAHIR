"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import ManualPaymentPanel from "@/components/ManualPaymentPanel";

function Success() {
  const params = useSearchParams();
  const order = params.get("order");
  const paymentMethod = params.get("method") || "";
  const paymentTotalValue = params.get("total");
  const paymentTotal = paymentTotalValue === null ? null : Number(paymentTotalValue);
  const isManualPayment = ["bkash", "nagad", "bank_transfer"].includes(paymentMethod);
  const [instructions, setInstructions] = useState(null);
  const [instructionsLoading, setInstructionsLoading] = useState(isManualPayment);
  const [instructionsError, setInstructionsError] = useState("");

  useEffect(() => {
    if (!isManualPayment) return undefined;
    let active = true;

    fetch("/api/payment-instructions")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load payment instructions.");
        if (active) setInstructions(data);
      })
      .catch((error) => {
        console.error("load payment instructions error:", error);
        if (active) setInstructionsError("Payment instructions could not be loaded. Please contact the store before sending payment.");
      })
      .finally(() => {
        if (active) setInstructionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isManualPayment]);

  return (
    <div className="container section" style={{ textAlign: "center", maxWidth: 600, margin: "0 auto" }}>
      <h1>Order Placed!</h1>
      <p style={{ margin: "16px 0" }}>Thank you for your order. Your order number is <strong>{order}</strong>.</p>
      <p style={{ color: "var(--color-text-muted)" }}>We will contact you shortly regarding delivery and payment.</p>
      {order && isManualPayment && (
        <ManualPaymentPanel
          orderNumber={order}
          paymentMethod={paymentMethod}
          amount={Number.isFinite(paymentTotal) ? paymentTotal : null}
          instructions={instructions}
          instructionsLoading={instructionsLoading}
          instructionsError={instructionsError}
        />
      )}
      <div style={{ marginTop: 24, display: "flex", gap: 12, justifyContent: "center" }}>
        <Link href="/shop" className="btn btn-primary">Continue Shopping</Link>
        <Link href="/account" className="btn btn-outline">View Orders</Link>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="container section" style={{ textAlign: "center" }}>Loading...</div>}>
      <Success />
    </Suspense>
  );
}
