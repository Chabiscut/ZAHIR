import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <p className="hero-eyebrow">ZAHIR · Premium Fragrances</p>
            <h1>Scent that speaks before you do.</h1>
            <p>
              Discover ZAHIR, a curated collection of premium fragrances crafted for the discerning.
              Authentic scents, delivered across Bangladesh.
            </p>
            <div className="hero-actions">
              <Link href="/shop" className="btn btn-primary">Shop Now</Link>
              <Link href="/about" className="btn btn-outline">Our Story</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-title">
            <h2>Bestsellers</h2>
            <p>Our most loved fragrances, chosen by customers across Bangladesh.</p>
          </div>
          <div className="state">
            <h3>Products coming soon</h3>
            <p>Our collection is being prepared. Check back shortly.</p>
          </div>
        </div>
      </section>

      <section className="section" style={{ background: "var(--color-bg-2)" }}>
        <div className="container">
          <div className="section-title">
            <h2>Why ZAHIR</h2>
            <p>Crafted with care, delivered with trust.</p>
          </div>
          <div className="feature-grid">
            <div className="feature-card">
              <h3>Authentic Quality</h3>
              <p>Every fragrance is sourced and verified for authenticity before it reaches you.</p>
            </div>
            <div className="feature-card">
              <h3>Cash on Delivery</h3>
              <p>Pay when your order arrives. Safe, simple, and convenient across Bangladesh.</p>
            </div>
            <div className="feature-card">
              <h3>Island-wide Delivery</h3>
              <p>Reliable shipping to every district, with tracking updates at every step.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-title">
            <h2>The ZAHIR Story</h2>
            <p>A brand built on the belief that a fragrance is more than a scent — it is a memory.</p>
          </div>
          <div style={{ maxWidth: 720, margin: "0 auto", textAlign: "center", color: "var(--color-text-muted)" }}>
            <p>
              ZAHIR was founded with a single purpose: to bring premium, authentic fragrances to fragrance lovers
              across Bangladesh. We curate each scent with care, ensuring quality, longevity, and value in every bottle.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
