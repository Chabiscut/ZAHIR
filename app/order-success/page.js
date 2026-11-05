"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";

function Success() {
  const params = useSearchParams();
  const order = params.get("order");
  return (
    <div className="container section" style={{ textAlign: "center", maxWidth: 600, margin: "0 auto" }}>
      <h1>Order Placed!</h1>
      <p style={{ margin: "16px 0" }}>Thank you for your order. Your order number is <strong>{order}</strong>.</p>
      <p style={{ color: "var(--color-text-muted)" }}>We will contact you shortly regarding delivery and payment.</p>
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
