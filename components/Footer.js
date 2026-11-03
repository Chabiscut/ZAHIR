"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function Footer() {
  const [year, setYear] = useState("");
  useEffect(() => setYear(String(new Date().getFullYear())), []);
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h4>ZAHIR</h4>
            <p>Premium fragrances crafted for the discerning. Authentic scents, delivered across Bangladesh.</p>
          </div>
          <div>
            <h4>Shop</h4>
            <p><Link href="/shop">All Fragrances</Link></p>
            <p><Link href="/shop?collection=new">New Arrivals</Link></p>
            <p><Link href="/shop?collection=bestsellers">Bestsellers</Link></p>
          </div>
          <div>
            <h4>Company</h4>
            <p><Link href="/about">About</Link></p>
            <p><Link href="/contact">Contact</Link></p>
            <p><Link href="/shipping">Shipping Policy</Link></p>
            <p><Link href="/returns">Return & Exchange</Link></p>
          </div>
          <div>
            <h4>Legal</h4>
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
