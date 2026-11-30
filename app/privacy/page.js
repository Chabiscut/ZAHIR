import Link from "next/link";
import PolicyPage from "@/components/PolicyPage";

export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Privacy Policy"
      intro="How ZAHIR collects, uses, and protects information when you browse, sign in, or place an order."
      notice="STARTER POLICY — DRAFT FOR REVIEW. Replace bracketed placeholders and have this policy reviewed before publication. It is not legal advice."
    >
      <section className="policy-section">
        <h2>1. About this policy</h2>
        <p>
          This draft describes the current ZAHIR website experience. The website is
          operated by <strong>[legal business name]</strong> in <strong>[business location]</strong>.
          Confirm the responsible business, applicable privacy requirements, and effective
          date before publishing.
        </p>
      </section>

      <section className="policy-section">
        <h2>2. Information we collect</h2>
        <ul>
          <li>
            <strong>Account information:</strong> your name, email address, profile image,
            and provider account identifier when you sign in with Google or, when enabled,
            Facebook. We do not ask for your Google or Facebook password.
          </li>
          <li>
            <strong>Order and delivery information:</strong> the name, phone number,
            delivery address, district, optional city/area, optional email, and order notes
            you submit at checkout, along with ordered items, quantities, prices, discounts,
            delivery charges, and order status.
          </li>
          <li>
            <strong>Payment records:</strong> selected payment method, payment status, and
            any transaction reference you submit for a configured manual payment method.
            The site does not ask you to provide a payment PIN or one-time password.
          </li>
          <li>
            <strong>Saved items and cart:</strong> guest cart and wishlist data are kept in
            browser storage. A signed-in wishlist is associated with your account.
          </li>
        </ul>
        <p>
          Phone registration is currently a demonstration only. A number entered in that
          demo is not sent to ZAHIR, is not verified, and is not saved or used to create an account.
        </p>
      </section>

      <section className="policy-section">
        <h2>3. How we use information</h2>
        <p>Information is used to operate the store and, as applicable, to:</p>
        <ul>
          <li>create and maintain customer accounts and saved wishlists;</li>
          <li>receive, process, and fulfill orders and deliver them to the address provided;</li>
          <li>record payment status and verify manual payment references;</li>
          <li>respond to customer questions and resolve order issues;</li>
          <li>protect the website, prevent misuse, and maintain accurate order records; and</li>
          <li>meet applicable record-keeping obligations after those requirements are confirmed.</li>
        </ul>
      </section>

      <section className="policy-section">
        <h2>4. Sign-in, payments, and service providers</h2>
        <p>
          If you choose Google or Facebook sign-in, that provider handles authentication
          under its own privacy policy. ZAHIR receives the profile information the provider
          makes available for the sign-in.
        </p>
        <p>
          Cash on Delivery is available. bKash, Nagad, or bank transfer may be offered when
          configured. For manual payments, payment is made through the selected provider
          outside the website; ZAHIR records the payment method, status, and submitted
          reference. Do not share a PIN or one-time password with anyone.
        </p>
        <p>
          The website relies on <strong>[identify database and hosting providers]</strong>
          to operate. Necessary order details may be shared with <strong>[identify delivery
          providers]</strong> to complete delivery. Confirm the providers and any relevant
          data locations before publication. Sale or advertising-related sharing statement:
          <strong> [add the confirmed practice before publication]</strong>.
        </p>
      </section>

      <section className="policy-section">
        <h2>5. Browser storage and sessions</h2>
        <p>
          Essential session technologies may be used to keep you signed in and protect
          account features. The cart and guest wishlist are stored in your browser so they
          remain available on that browser. Clearing browser storage may remove those items
          or sign you out.
        </p>
      </section>

      <section className="policy-section">
        <h2>6. Retention and security</h2>
        <p>
          Order and account information is kept for the period needed to operate the
          service and maintain relevant records. Before publication, specify the retention
          periods, deletion process, and any legally required retention: <strong>[add approved retention details]</strong>.
        </p>
        <p>
          Describe the safeguards actually used to protect information before publication:
          <strong> [add approved security details]</strong>. No website or method of
          electronic storage can be guaranteed completely secure.
        </p>
      </section>

      <section className="policy-section">
        <h2>7. Your choices and requests</h2>
        <p>
          You can update some account details through your account. For questions or
          requests to access, correct, or delete information, use the available options on
          our <Link href="/contact">Contact page</Link>. Add the approved request process and
          response details here before publication.
        </p>
      </section>

      <section className="policy-section">
        <h2>8. Updates to this policy</h2>
        <p>
          We may update this notice when the website or its data practices change. Add the
          effective date and a description of material changes when updating the published
          policy. Effective date: <strong>[add date]</strong>.
        </p>
      </section>
    </PolicyPage>
  );
}
