import Link from "next/link";

function getSupportEmail() {
  const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

function getWhatsAppNumber() {
  const digits = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/\D/g, "") || "";
  return /^\d{8,15}$/.test(digits) ? digits : null;
}

export default function ContactPage() {
  const supportEmail = getSupportEmail();
  const whatsAppNumber = getWhatsAppNumber();

  return (
    <div className="container section contact-page">
      <header className="contact-header">
        <p className="policy-eyebrow">WE’RE HERE TO HELP</p>
        <h1>Contact ZAHIR</h1>
        <p>
          Questions about a fragrance or an order? Choose a support channel below.
          Contact details will appear here once they have been configured.
        </p>
      </header>

      <div className="contact-channel-grid">
        <section className="contact-channel">
          <span className="contact-channel-icon" aria-hidden="true">@</span>
          <h2>Email support</h2>
          {supportEmail ? (
            <>
              <p>Send us a message and include your order number if your question is about an order.</p>
              <a className="contact-action" href={`mailto:${supportEmail}?subject=${encodeURIComponent("ZAHIR customer support")}`}>
                Email {supportEmail}
              </a>
            </>
          ) : (
            <>
              <p className="contact-pending">[Support email not configured]</p>
              <p>Set the public support email to activate this contact option.</p>
            </>
          )}
        </section>

        <section className="contact-channel">
          <span className="contact-channel-icon" aria-hidden="true">↗</span>
          <h2>WhatsApp support</h2>
          {whatsAppNumber ? (
            <>
              <p>Message us on WhatsApp and include your order number if your question is about an order.</p>
              <a
                className="contact-action"
                href={`https://wa.me/${whatsAppNumber}`}
                rel="noopener noreferrer"
                target="_blank"
              >
                Chat on WhatsApp
              </a>
            </>
          ) : (
            <>
              <p className="contact-pending">[WhatsApp number not configured]</p>
              <p>Set the public WhatsApp number, including country code, to activate this option.</p>
            </>
          )}
        </section>
      </div>

      <p className="contact-help-links">
        You may also find an answer in our <Link href="/#faq">FAQs</Link> or review our{" "}
        <Link href="/shipping">shipping information</Link>.
      </p>
    </div>
  );
}
