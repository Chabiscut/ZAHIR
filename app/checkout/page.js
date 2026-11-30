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
        <div className="hero min-h-[30vh] bg-base-200 rounded-2xl">
          <div className="hero-content text-center">
            <div>
              <h3 className="text-2xl font-bold mb-3">Your cart is empty</h3>
              <Link href="/shop" className="btn btn-primary">Shop Now</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container section">
      <h1 className="mb-6">Checkout</h1>
      <div className="grid gap-8" style={{ gridTemplateColumns: "2fr 1fr", alignItems: "start" }}>
        {/* Checkout form */}
        <form onSubmit={submit} className="card bg-base-100 shadow-sm border border-base-200">
          <div className="card-body gap-4">
            <h2 className="card-title text-lg">Delivery Information</h2>

            <label className="form-control w-full">
              <div className="label"><span className="label-text font-medium">Full Name</span></div>
              <input className="input input-bordered w-full" value={form.fullName} onChange={(e) => update("fullName", e.target.value)} required />
            </label>

            <div className="grid grid-cols-2 gap-4">
              <label className="form-control w-full">
                <div className="label"><span className="label-text font-medium">Email <span className="opacity-60">(optional)</span></span></div>
                <input className="input input-bordered w-full" type="email" value={form.email} onChange={(e) => update("email", e.target.value)} />
              </label>
              <label className="form-control w-full">
                <div className="label"><span className="label-text font-medium">Phone</span></div>
                <input className="input input-bordered w-full" value={form.phone} onChange={(e) => update("phone", e.target.value)} required />
              </label>
            </div>

            <label className="form-control w-full">
              <div className="label"><span className="label-text font-medium">Delivery Address</span></div>
              <textarea className="textarea textarea-bordered w-full" rows={3} value={form.address} onChange={(e) => update("address", e.target.value)} required />
            </label>

            <div className="grid grid-cols-2 gap-4">
              <label className="form-control w-full">
                <div className="label"><span className="label-text font-medium">District / City</span></div>
                <input className="input input-bordered w-full" value={form.district} onChange={(e) => update("district", e.target.value)} required />
              </label>
              <label className="form-control w-full">
                <div className="label"><span className="label-text font-medium">Area <span className="opacity-60">(optional)</span></span></div>
                <input className="input input-bordered w-full" value={form.city} onChange={(e) => update("city", e.target.value)} />
              </label>
            </div>

            <label className="form-control w-full">
              <div className="label"><span className="label-text font-medium">Order Notes <span className="opacity-60">(optional)</span></span></div>
              <textarea className="textarea textarea-bordered w-full" rows={2} value={form.notes} onChange={(e) => update("notes", e.target.value)} />
            </label>

            <div className="divider text-xs font-semibold tracking-widest opacity-50">PAYMENT</div>

            <label className="form-control w-full">
              <div className="label"><span className="label-text font-medium">Payment Method</span></div>
              <select className="select select-bordered w-full" value={form.paymentMethod} onChange={(e) => update("paymentMethod", e.target.value)}>
                <option value="cod">Cash on Delivery</option>
                <option value="bkash" disabled={!paymentAvailability.bkash}>bKash (manual)</option>
                <option value="nagad" disabled={!paymentAvailability.nagad}>Nagad (manual)</option>
                <option value="bank_transfer" disabled={!paymentAvailability.bank_transfer}>Bank Transfer</option>
              </select>
            </label>

            {paymentAvailabilityLoading && (
              <div className="alert alert-info py-2 text-sm" role="status">
                <span className="loading loading-spinner loading-xs" /> Loading payment methods…
              </div>
            )}
            {paymentAvailabilityError && (
              <div className="alert alert-warning py-2 text-sm" role="alert">{paymentAvailabilityError}</div>
            )}
            {!paymentAvailabilityLoading && !paymentAvailabilityError && !Object.values(paymentAvailability).some(Boolean) && (
              <div className="alert alert-info py-2 text-sm" role="status">Manual payment accounts are not configured yet. Cash on Delivery is available.</div>
            )}
            {form.paymentMethod !== "cod" && (
              <div className="alert alert-warning py-2 text-sm">
                After placing your order, you&rsquo;ll see payment details and a secure form to submit your transaction reference. Never share your PIN or OTP.
              </div>
            )}

            <div className="divider text-xs font-semibold tracking-widest opacity-50">DISCOUNT</div>

            <div>
              <label className="label" htmlFor="checkout-coupon-code"><span className="label-text font-medium">Discount code</span></label>
              <div className="join w-full">
                <input
                  id="checkout-coupon-code"
                  className="input input-bordered join-item flex-1"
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
                <button type="button" className="btn btn-neutral join-item" onClick={applyCoupon} disabled={couponApplying || submitting || !couponCode.trim()}>
                  {couponApplying ? <span className="loading loading-spinner loading-xs" /> : "Apply"}
                </button>
                {appliedCoupon && (
                  <button
                    type="button"
                    className="btn btn-ghost join-item text-error"
                    onClick={() => { setCouponCode(""); setCouponQuote(null); setCouponError(""); }}
                    aria-label="Remove coupon"
                  >
                    ✕
                  </button>
                )}
              </div>
              {couponError && <p className="text-error text-sm mt-1" role="alert">{couponError}</p>}
              {appliedCoupon && (
                <div className="badge badge-success gap-1 mt-2">✓ {appliedCoupon.code} — saved ৳{appliedCoupon.discount}</div>
              )}
            </div>

            {error && (
              <div className="alert alert-error py-2 text-sm" role="alert">{error}</div>
            )}

            <button className="btn btn-primary w-full" type="submit" disabled={submitting || couponApplying}>
              {submitting ? <><span className="loading loading-spinner loading-sm" /> Placing order…</> : "Place Order"}
            </button>
          </div>
        </form>

        {/* Order summary sidebar */}
        <div className="card bg-base-100 shadow-sm border border-base-200 sticky top-24">
          <div className="card-body gap-3">
            <h2 className="card-title">Order Summary</h2>
            <div className="divider my-0" />
            {items.map((i) => (
              <div key={i.productId + (i.variantSize || "")} className="flex justify-between text-sm">
                <span className="truncate pr-2">{i.name} × {i.quantity}</span>
                <span className="font-medium shrink-0">৳{i.price * i.quantity}</span>
              </div>
            ))}
            <div className="divider my-0" />
            <div className="flex justify-between text-sm"><span>Subtotal</span><span>৳{subtotal}</span></div>
            {appliedCoupon && (
              <div className="flex justify-between text-sm text-success font-medium">
                <span>Coupon ({appliedCoupon.code})</span><span>−৳{appliedCoupon.discount}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span>Delivery</span>
              <span>{(appliedCoupon?.deliveryCharge ?? couponDelivery) === 0
                ? <span className="badge badge-success badge-sm">Free</span>
                : `৳${appliedCoupon?.deliveryCharge ?? couponDelivery}`}
              </span>
            </div>
            <div className="divider my-0" />
            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span>৳{appliedCoupon?.total ?? subtotal + couponDelivery}</span>
            </div>
            <p className="text-xs opacity-60">Final prices confirmed securely when you place the order.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
