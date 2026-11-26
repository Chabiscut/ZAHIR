import Image from "next/image";
import Link from "next/link";
import ProfileMenu from "@/components/ProfileMenu";
import CartIndicator from "@/components/CartIndicator";
import WishlistIndicator from "@/components/WishlistIndicator";

function NavigationIcon({ type }) {
  const paths = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
    shop: <><rect x="4" y="4" width="6" height="6" /><rect x="14" y="4" width="6" height="6" /><rect x="4" y="14" width="6" height="6" /><rect x="14" y="14" width="6" height="6" /></>,
    account: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    brands: <><path d="M4 7.5 12 3l8 4.5-8 4.5-8-4.5Z" /><path d="M4 12l8 4.5 8-4.5M4 16.5 12 21l8-4.5" /></>,
    wishlist: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
  };

  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[type]}</svg>;
}

export default function Navbar() {
  return (
    <>
      <div className="announcement-bar">Free delivery on orders of ৳3,000 or more <span>·</span> Cash on delivery available</div>
      <header className="navbar">
        <div className="nav-header-main container">
          <Link href="/" className="nav-brand">
            <Image src="/logo.jpg" alt="ZAHIR logo" width={42} height={42} style={{ objectFit: "contain" }} />
            <span>ZAHIR<small>FIND YOUR SIGNATURE</small></span>
          </Link>
          <form action="/shop" method="get" className="nav-search-form" role="search">
            <span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg></span>
            <input type="search" name="q" placeholder="Search by fragrance name" aria-label="Search fragrances" />
            <button type="submit">Search</button>
          </form>
          <div className="nav-actions">
            <WishlistIndicator />
            <CartIndicator />
            <ProfileMenu />
          </div>
        </div>
        <nav className="nav-category-row" aria-label="Main navigation">
          <Link href="/shop">All fragrances</Link>
          <Link href="/shop?sort=newest">New arrivals</Link>
          <Link href="/shop?sort=top-selling">Bestsellers</Link>
          <Link href="/brands">Brands</Link>
          <Link href="/about">Our story</Link>
          <Link href="/contact">Contact</Link>
        </nav>
      </header>
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <Link href="/"><NavigationIcon type="home" /><span>Home</span></Link>
        <Link href="/shop"><NavigationIcon type="shop" /><span>Shop</span></Link>
        <Link href="/brands"><NavigationIcon type="brands" /><span>Brands</span></Link>
        <Link href="/wishlist"><NavigationIcon type="wishlist" /><span>Wishlist</span></Link>
        <Link href="/account"><NavigationIcon type="account" /><span>Profile</span></Link>
      </nav>
    </>
  );
}
