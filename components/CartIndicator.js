"use client";

import Link from "next/link";
import { useCart } from "@/contexts/CartContext";

export default function CartIndicator() {
  const { count } = useCart();

  return (
    <Link href="/cart" className="nav-cart" aria-label={`Shopping bag, ${count} items`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" />
      </svg>
      <span className="nav-cart-label">Bag</span>
      {count > 0 && <span className="nav-cart-count">{count}</span>}
    </Link>
  );
}
