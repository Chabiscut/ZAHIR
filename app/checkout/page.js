"use client";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getDeliveryCharge } from "@/lib/orderPricing";

function makeKey() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "k-" + Date.now() + "-" + Math.random().toString(36).slice(2);
}

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const router = useRouter();
  const cartSignature = JSON.stringify(items.map((item) => [item.productId, item.variantSize || "", item.quantity]));
  const couponDelivery = getDeliveryCharge(subtotal);
  const paymentSubmissionToken = useRef(null);

  const [form, setForm] = useState({
    fullName: "", email: "", phone: "", address: "", district: "", city: "", notes: "",
    paymentMethod: "cod",
  });
  const [key] = useState(makeKey);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [paymentAvailability, setPaymentAvailability] = useState({
    bkash: false,
    nagad: false,
    bank_transfer: false,
  });
  const [paymentAvailabilityError, setPaymentAvailabilityError] = useState("");
  const [paymentAvailabilityLoading, setPaymentAvailabilityLoading] = useState(true);
  const [couponCode, setCouponCode] = useState("");
  const [couponQuote, setCouponQuote] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [couponApplying, setCouponApplying] = useState(false);

  const appliedCoupon = couponQuote
    && couponQuote.cartSignature === cartSignature
    && couponQuote.code === couponCode.trim().toUpperCase()
    ? couponQuote
    : null;

  useEffect(() => {
    let active = true;

    fetch("/api/payment-instructions")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load payment options.");
        if (active) setPaymentAvailability(data.availability);
      })
      .catch((loadError) => {
        console.error("load payment options error:", loadError);
        if (active) setPaymentAvailabilityError("Manual payment options are unavailable. Cash on Delivery is still available.");
      })
      .finally(() => {
        if (active) setPaymentAvailabilityLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function update(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function applyCoupon() {
    setCouponApplying(true);
    setCouponError("");
    setCouponQuote(null);
    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            variantSize: item.variantSize,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to apply coupon.");
      setCouponQuote({ ...data, cartSignature });
    } catch (applyError) {
      setCouponError(applyError.message || "Unable to apply coupon.");
    } finally {
      setCouponApplying(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      let submissionToken = null;
      if (form.paymentMethod !== "cod") {
        if (!paymentSubmissionToken.current) {
          if (!window.crypto?.getRandomValues) {
            throw new Error("Secure payment confirmation is unavailable in this browser.");
          }
          const bytes = new Uint8Array(32);
          window.crypto.getRandomValues(bytes);
          paymentSubmissionToken.current = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
        }
        submissionToken = paymentSubmissionToken.current;
      }

      const payload = {
        clientOrderId: key,
        customer: {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          address: form.address,
          district: form.district,
          city: form.city,
        },
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, variantSize: i.variantSize, name: i.name })),
        paymentMethod: form.paymentMethod,
        paymentSubmissionToken: submissionToken,
        notes: form.notes,
        couponCode: appliedCoupon?.code || "",
      };
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Failed to place order.");
        return;
      }

      let fallbackPaymentToken = "";
      if (data.paymentSubmissionToken && data.order.paymentMethod !== "cod") {
        const paymentSession = JSON.stringify({
          token: data.paymentSubmissionToken,
          method: data.order.paymentMethod,
          total: data.order.total,
          reference: "",
          submitted: false,
        });
        try {
          window.sessionStorage.setItem(`zahir-payment-${data.order.orderNumber}`, paymentSession);
        } catch (storageError) {
          console.error("save payment submission session error:", storageError);
          fallbackPaymentToken = `#paymentToken=${encodeURIComponent(data.paymentSubmissionToken)}`;
        }
      }

      clear();
      const successParams = new URLSearchParams({ order: data.order.orderNumber });
      if (data.order.paymentMethod !== "cod") {
        successParams.set("method", data.order.paymentMethod);
        successParams.set("total", String(data.order.total));
      }
      router.push(`/order-success?${successParams.toString()}${fallbackPaymentToken}`);
    } catch (submitError) {
      console.error("checkout submit error:", submitError);
      setError(submitError.message || "Could not place the order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="container section">
        <div className="state"><h3>Your cart is empty</h3><Link href="/shop" className="btn btn-primary" style={{ marginTop: 16 }}>Shop Now</Link></div>
      </div>
    );
  }

  return (
    <div className="container section">
      <h1>Checkout</h1>
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 32, marginTop: 24 }}>
        <form onSubmit={submit}>
          <div className="form-group"><label>Full Name</label><input value={form.fullName} onChange={(e) => update("fullName", e.target.value)} required /></div>
          <div className="form-group"><label>Email (optional)</label><input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} /></div>
          <div className="form-group"><label>Phone</label><input value={form.phone} onChange={(e) => update("phone", e.target.value)} required /></div>
          <div className="form-group"><label>Delivery Address</label><textarea rows={3} value={form.address} onChange={(e) => update("address", e.target.value)} required /></div>
          <div className="form-group"><label>District / City</label><input value={form.district} onChange={(e) => update("district", e.target.value)} required /></div>
          <div className="form-group"><label>Area (optional)</label><input value={form.city} onChange={(e) => update("city", e.target.value)} /></div>
          <div className="form-group"><label>Order Notes (optional)</label><textarea rows={2} value={form.notes} onChange={(e) => update("notes", e.target.value)} /></div>
          <div className="form-group">
            <label>Payment Method</label>
            <select value={form.paymentMethod} onChange={(e) => update("paymentMethod", e.target.value)}>
              <option value="cod">Cash on Delivery</option>
              <option value="bkash" disabled={!paymentAvailability.bkash}>bKash (manual)</option>
              <option value="nagad" disabled={!paymentAvailability.nagad}>Nagad (manual)</option>
              <option value="bank_transfer" disabled={!paymentAvailability.bank_transfer}>Bank Transfer</option>
            </select>
          </div>
          {paymentAvailabilityLoading && <p className="checkout-payment-note" role="status">Loading available payment methods…</p>}
          {paymentAvailabilityError && <p className="checkout-payment-error" role="alert">{paymentAvailabilityError}</p>}
          {!paymentAvailabilityLoading && !paymentAvailabilityError && !Object.values(paymentAvailability).some(Boolean) && (
            <p className="checkout-payment-note" role="status">Manual payment accounts are not configured yet. Cash on Delivery is available.</p>
          )}
          {form.paymentMethod !== "cod" && (
            <div className="checkout-payment-note">
              <p>After placing your order, you’ll see the payment details and a secure form to submit your transaction reference. Your payment remains pending until verified. Never share your PIN or OTP.</p>
            </div>
          )}
          <div className="checkout-coupon">
            <label htmlFor="checkout-coupon-code">Discount code</label>
            <div className="checkout-coupon-controls">
              <input
                id="checkout-coupon-code"
                autoComplete="off"
                maxLength={32}
                value={couponCode}
                onChange={(event) => {
                  setCouponCode(event.target.value.toUpperCase());
                  setCouponQuote(null);
                  setCouponError("");
                }}
                placeholder="Enter code"
              />
              <button type="button" className="btn btn-secondary" onClick={applyCoupon} disabled={couponApplying || submitting || !couponCode.trim()}>
                {couponApplying ? "Checking…" : "Apply"}
              </button>
              {appliedCoupon && (
                <button
                  type="button"
                  className="checkout-coupon-remove"
                  onClick={() => { setCouponCode(""); setCouponQuote(null); setCouponError(""); }}
                  aria-label="Remove coupon"
                >
                  Remove
                </button>
              )}
            </div>
            {couponError && <p className="checkout-coupon-error" role="alert">{couponError}</p>}
            {appliedCoupon && <p className="checkout-coupon-success" role="status">{appliedCoupon.code} applied. Savings ৳{appliedCoupon.discount}.</p>}
          </div>
          {error && <p style={{ color: "var(--color-danger)", marginBottom: 12 }}>{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={submitting || couponApplying} style={{ width: "100%" }}>
            {submitting ? "Placing order..." : "Place Order"}
          </button>
        </form>
        <div style={{ border: "1px solid var(--color-border)", borderRadius: 8, padding: 20, height: "fit-content" }}>
          <h2>Order Summary</h2>
          {items.map((i) => (
            <div key={i.productId + (i.variantSize || "")} style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: "0.9rem" }}>
              <span>{i.name} × {i.quantity}</span>
              <span>৳{i.price * i.quantity}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}><span>Subtotal</span><span>৳{subtotal}</span></div>
          {appliedCoupon && <div className="checkout-summary-discount"><span>Coupon ({appliedCoupon.code})</span><span>−৳{appliedCoupon.discount}</span></div>}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}><span>Delivery</span><span>{(appliedCoupon?.deliveryCharge ?? couponDelivery) === 0 ? "Free" : `৳${appliedCoupon?.deliveryCharge ?? couponDelivery}`}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontWeight: 600, fontSize: "1.2rem" }}><span>Total</span><span>৳{appliedCoupon?.total ?? subtotal + couponDelivery}</span></div>
          <p className="checkout-summary-note">Final prices and discounts are confirmed securely when you place the order.</p>
        </div>
      </div>
    </div>
  );
}
