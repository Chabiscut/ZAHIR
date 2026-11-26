"use client";
import Link from "next/link";

export default function Footer() {
  const year = String(new Date().getFullYear());
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="footer-wordmark">ZAHIR<span>®</span></Link>
            <p>A considered collection of fragrances, chosen with care and delivered across Bangladesh.</p>
          </div>
          <div>
            <h4>The collection</h4>
            <p><Link href="/shop">All Fragrances</Link></p>
            <p><Link href="/shop?sort=newest">New Arrivals</Link></p>
            <p><Link href="/shop?sort=top-selling">Bestsellers</Link></p>
            <p><Link href="/brands">Shop by Brand</Link></p>
            <p><Link href="/wishlist">Wishlist</Link></p>
          </div>
          <div>
            <h4>Discover</h4>
            <p><Link href="/about">About</Link></p>
            <p><Link href="/contact">Contact</Link></p>
            <p><Link href="/#faq">FAQs</Link></p>
            <p><Link href="/shipping">Shipping Policy</Link></p>
            <p><Link href="/returns">Return & Exchange</Link></p>
          </div>
          <div>
            <h4>Information</h4>
            <p><Link href="/privacy">Privacy Policy</Link></p>
            <p><Link href="/terms">Terms & Conditions</Link></p>
          </div>
        </div>
        <div className="footer-bottom">
          © {year} ZAHIR. All rights reserved. Prices in BDT (৳).
        </div>
      </div>
    </footer>
  );
}
