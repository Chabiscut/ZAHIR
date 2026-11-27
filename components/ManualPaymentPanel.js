"use client";

import { useState } from "react";

const PAYMENT_METHOD_LABELS = {
  bkash: "bKash",
  nagad: "Nagad",
  bank_transfer: "Bank transfer",
};

function PaymentInstructions({ method, instructions }) {
  if (method === "bkash" && instructions?.bkash?.number) {
    return <p>Send the exact order total to this bKash account: <strong>{instructions.bkash.number}</strong>.</p>;
  }
  if (method === "nagad" && instructions?.nagad?.number) {
    return <p>Send the exact order total to this Nagad account: <strong>{instructions.nagad.number}</strong>.</p>;
  }
  if (
    method === "bank_transfer"
    && instructions?.bankTransfer?.bankName
    && instructions.bankTransfer.accountName
    && instructions.bankTransfer.accountNumber
  ) {
    const bank = instructions.bankTransfer;
    return (
      <dl className="order-payment-bank-details">
        <div><dt>Bank</dt><dd>{bank.bankName}</dd></div>
        <div><dt>Account name</dt><dd>{bank.accountName}</dd></div>
        <div><dt>Account number</dt><dd>{bank.accountNumber}</dd></div>
        {bank.branch && <div><dt>Branch</dt><dd>{bank.branch}</dd></div>}
        {bank.routingNumber && <div><dt>Routing number</dt><dd>{bank.routingNumber}</dd></div>}
      </dl>
    );
  }

  return <p className="order-payment-warning">Payment details are unavailable right now. Please contact the store before sending payment.</p>;
}

function getPaymentSubmissionToken(orderNumber) {
  try {
    const saved = window.sessionStorage.getItem(`zahir-payment-${orderNumber}`);
    const token = saved ? JSON.parse(saved)?.token : null;
    if (typeof token === "string" && token) return token;
  } catch (error) {
    console.error("read payment submission session error:", error);
  }

  return new URLSearchParams(window.location.hash.slice(1)).get("paymentToken") || "";
}

export default function ManualPaymentPanel({
  orderNumber,
  paymentMethod,
  amount,
  instructions,
  instructionsLoading = false,
  instructionsError = "",
  initialReference = "",
  initiallySubmitted = false,
  submittedAt = null,
}) {
  const [paymentReference, setPaymentReference] = useState(initialReference);
  const [referenceSubmitted, setReferenceSubmitted] = useState(initiallySubmitted);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const formattedSubmittedAt = submittedAt ? new Date(submittedAt).toLocaleString("en-BD") : null;

  async function submitReference(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const paymentToken = getPaymentSubmissionToken(orderNumber);
      const response = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/payment-reference`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentReference,
          ...(paymentToken ? { paymentSubmissionToken: paymentToken } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not submit the transaction reference.");

      setReferenceSubmitted(true);
      setMessage("Reference submitted. Your payment remains pending until the store verifies it.");
      let sessionSaved = true;
      if (paymentToken) {
        try {
          const storageKey = `zahir-payment-${orderNumber}`;
          const saved = JSON.parse(window.sessionStorage.getItem(storageKey) || "{}");
          window.sessionStorage.setItem(storageKey, JSON.stringify({
            ...saved,
            token: paymentToken,
            method: paymentMethod,
            total: amount,
            reference: paymentReference.trim(),
            submitted: true,
          }));
        } catch (storageError) {
          sessionSaved = false;
          console.error("save submitted payment reference error:", storageError);
        }
      }
      if (paymentToken && sessionSaved && new URLSearchParams(window.location.hash.slice(1)).has("paymentToken")) {
        window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}`);
      }
    } catch (submitError) {
      console.error("submit payment reference error:", submitError);
      setError(submitError.message || "Could not submit the transaction reference.");
    } finally {
      setSubmitting(false);
    }
  }

  const referenceInputId = `payment-reference-${orderNumber}`;

  return (
    <section className="order-payment-panel" aria-labelledby={`${referenceInputId}-heading`}>
      <h2 id={`${referenceInputId}-heading`}>{PAYMENT_METHOD_LABELS[paymentMethod]} payment</h2>
      {instructionsError ? (
        <p className="order-payment-warning" role="alert">{instructionsError}</p>
      ) : instructionsLoading ? (
        <p role="status">Loading payment instructions…</p>
      ) : (
        <PaymentInstructions method={paymentMethod} instructions={instructions} />
      )}
      {Number.isFinite(amount) && (
        <p className="order-payment-amount">
          Amount to transfer: <strong>৳{amount.toLocaleString("en-BD", { maximumFractionDigits: 0 })}</strong>
        </p>
      )}
      <p>Transfer the exact amount, then submit the transaction reference below. Never share your PIN or OTP.</p>
      {formattedSubmittedAt && <p>Last submitted {formattedSubmittedAt}.</p>}
      <form className="order-payment-reference-form" onSubmit={submitReference}>
        <label htmlFor={referenceInputId}>Transaction reference / ID</label>
        <input
          id={referenceInputId}
          name="paymentReference"
          value={paymentReference}
          onChange={(event) => setPaymentReference(event.target.value)}
          minLength={3}
          maxLength={100}
          required
          autoComplete="off"
        />
        {error && <p className="order-payment-warning" role="alert">{error}</p>}
        {message && <p className="order-payment-confirmation" role="status">{message}</p>}
        {referenceSubmitted && !message && <p className="order-payment-confirmation" role="status">Reference submitted for verification.</p>}
        <button className="btn btn-primary" type="submit" disabled={submitting}>
          {submitting ? "Submitting…" : referenceSubmitted ? "Update reference" : "Submit reference"}
        </button>
      </form>
    </section>
  );
}
