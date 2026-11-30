import Link from "next/link";
import PolicyPage from "@/components/PolicyPage";

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms & Conditions"
      intro="The basic terms for browsing ZAHIR and placing fragrance orders through this website."
      notice="STARTER TERMS — DRAFT FOR REVIEW. Replace bracketed placeholders and have these terms reviewed before publication. They are not legal advice."
    >
      <section className="policy-section">
        <h2>1. About these terms</h2>
        <p>
          This website is operated by <strong>[legal business name]</strong>, located in
          <strong> [business location]</strong>. These starter terms apply to your use of
          the ZAHIR website and its ordering features. Confirm the business identity,
          governing law, and effective date before publication.
        </p>
      </section>

      <section className="policy-section">
        <h2>2. Accounts and sign-in</h2>
        <p>
          You may browse without an account. Google sign-in and, when configured,
          Facebook sign-in are available for account features. You are responsible for
          using an account you control and keeping access to it secure. Sign-in is also
          subject to the selected provider’s terms.
        </p>
        <p>
          Phone-number registration is a UI demonstration only. It does not send an SMS,
          verify a phone number, or create an account.
        </p>
      </section>

      <section className="policy-section">
        <h2>3. Products, prices, and availability</h2>
        <p>
          Product details, images, prices, and availability are displayed on the website
          and may change. We take care to present product information accurately, but
          display differences may occur. The checkout shows the order total, including
          applicable discounts and delivery charges, before you place an order.
        </p>
        <p>Prices are shown in Bangladeshi Taka (BDT) unless stated otherwise.</p>
      </section>

      <section className="policy-section">
        <h2>4. Orders and payment</h2>
        <p>
          Provide accurate contact and delivery information when placing an order. The
          order confirmation page shows an order number; an order may remain pending while
          it is processed or payment is verified. Contact us with the order number if you
          need help.
        </p>
        <p>
          Cash on Delivery is available. bKash, Nagad, and bank transfer are offered only
          when the relevant payment instructions are configured. For manual payments,
          follow the instructions shown after checkout and submit the requested transaction
          reference. Payment remains pending until it is verified. Never share your PIN or
          one-time password.
        </p>
      </section>

      <section className="policy-section">
        <h2>5. Shipping and delivery</h2>
        <p>
          Delivery is currently available across Bangladesh. The current delivery charge
          is ৳60, with free delivery for a merchandise subtotal of ৳3,000 or more. The
          threshold is calculated before coupon discounts. See the <Link href="/shipping">Shipping Policy</Link>
          for current details.
        </p>
        <p>
          Delivery estimates have not been finalized. Add confirmed delivery timeframes
          and any applicable exceptions before publishing a final policy.
        </p>
      </section>

      <section className="policy-section">
        <h2>6. Cancellation, returns, exchanges, and refunds</h2>
        <p>
          To request an order cancellation, contact us promptly with your order number.
          Whether a request can be completed may depend on the order’s fulfillment status.
          Add the approved cancellation cutoff and process before publication.
        </p>
        <p>
          The detailed return, exchange, and refund rules are not finalized. No return
          period, eligibility condition, or refund timeline is promised in these starter
          terms. Check the <Link href="/returns">Return &amp; Exchange Policy</Link> for updates.
        </p>
      </section>

      <section className="policy-section">
        <h2>7. Customer responsibilities and acceptable use</h2>
        <p>You agree to provide accurate order information and to use the website lawfully. Do not:</p>
        <ul>
          <li>place fraudulent orders or use information that you are not authorized to provide;</li>
          <li>attempt to access another person’s account or non-public parts of the website;</li>
          <li>disrupt the site, interfere with its security, or introduce malicious code; or</li>
          <li>copy or misuse website content, images, or branding without permission.</li>
        </ul>
      </section>

      <section className="policy-section">
        <h2>8. Website availability and liability</h2>
        <p>
          We aim to keep the website available and current, but do not guarantee
          uninterrupted access or that every listing will always be error-free. To the
          extent permitted by applicable law, ZAHIR is not responsible for indirect or
          consequential loss arising from website use. Nothing in these terms excludes
          rights or responsibilities that cannot legally be excluded.
        </p>
        <p>
          Confirm the final limitation wording and applicable consumer protections with a
          qualified local professional before publication.
        </p>
      </section>

      <section className="policy-section">
        <h2>9. Changes and governing law</h2>
        <p>
          We may update these terms as the website or its services change. Material
          updates should include a revised effective date: <strong>[add date]</strong>.
          Governing law and dispute forum: <strong>[confirm with local legal counsel]</strong>.
        </p>
      </section>

      <section className="policy-section">
        <h2>10. Contact</h2>
        <p>
          For questions about these terms, use the options on our <Link href="/contact">Contact page</Link>.
          Add the final business contact details before publishing.
        </p>
      </section>
    </PolicyPage>
  );
}
