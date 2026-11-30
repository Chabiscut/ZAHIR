import Link from "next/link";

export default function ReturnsPage() {
  return (
    <div className="container section return-policy-page">
      <div className="return-policy-card">
        <p className="policy-eyebrow">CUSTOMER CARE</p>
        <h1>Return &amp; Exchange Policy</h1>
        <p className="return-policy-notice">Return &amp; Exchange Policy – Coming Soon</p>
        <p>
          Our return, exchange, and refund policy is being finalized. We are not
          publishing a return period, eligibility conditions, or refund timeline yet.
        </p>
        <p>
          Please check this page again for the approved policy. You can also visit
          our <Link href="/contact">Contact page</Link> or <Link href="/shipping">Shipping Policy</Link>.
        </p>
      </div>
    </div>
  );
}
