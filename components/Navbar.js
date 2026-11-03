import Image from "next/image";
import Link from "next/link";

export default function Navbar() {
  return (
    <>
      <div className="announcement-bar">
        Free delivery within Dhaka on orders over ৳3,000 — Cash on Delivery available
      </div>
      <nav className="navbar">
        <div className="container">
          <Link href="/" className="nav-brand">
            <Image src="/logo.jpg" alt="ZAHIR logo" width={36} height={36} style={{ objectFit: "contain" }} />
            ZAHIR
          </Link>
          <div className="nav-links">
            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
          </div>
          <div className="nav-actions">
            <Link href="/cart" className="btn btn-outline" style={{ padding: "8px 16px", fontSize: "0.8rem" }}>
              Cart
            </Link>
            <Link href="/account" className="btn btn-outline" style={{ padding: "8px 16px", fontSize: "0.8rem" }}>
              Account
            </Link>
          </div>
        </div>
      </nav>
    </>
  );
}
