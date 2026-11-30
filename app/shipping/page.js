import Link from "next/link";
import PolicyPage from "@/components/PolicyPage";

export default function ShippingPage() {
  return (
    <PolicyPage
      title="Shipping Policy"
      intro="Delivery information for ZAHIR fragrance orders."
      notice="This page reflects the delivery rates currently used at checkout. Add confirmed delivery estimates before publishing a final policy."
    >
      <section className="policy-section">
        <h2>Delivery coverage</h2>
        <p>We currently offer delivery across Bangladesh. Please enter a complete delivery address, district, and reachable phone number at checkout.</p>
      </section>

      <section className="policy-section">
        <h2>Delivery charges</h2>
        <ul>
          <li>Orders with a merchandise subtotal below ৳3,000 have a ৳60 delivery charge.</li>
          <li>Orders with a merchandise subtotal of ৳3,000 or more qualify for free delivery.</li>
        </ul>
        <p>The free-delivery threshold is calculated from the merchandise subtotal before coupon discounts. The final delivery charge is shown at checkout.</p>
      </section>

      <section className="policy-section">
        <h2>Delivery timing</h2>
        <p><strong>[Add confirmed delivery estimates for Dhaka and other areas before publication.]</strong></p>
        <p>Delivery estimates have not been set in this starter policy, so no specific delivery date or timeframe is promised here.</p>
      </section>

      <section className="policy-section">
        <h2>Payment at delivery</h2>
        <p>Cash on Delivery is available. bKash, Nagad, and bank transfer are offered at checkout only when the store has configured the corresponding payment instructions.</p>
      </section>

      <p className="policy-related-link">
        For order questions, visit the <Link href="/contact">Contact page</Link>. See the <Link href="/returns">Return &amp; Exchange Policy</Link> for its current status.
      </p>
    </PolicyPage>
  );
}
