"use client";
import { useCart } from "@/contexts/CartContext";
import Link from "next/link";

export default function CartPage() {
  const { items, updateQty, removeItem, subtotal, count } = useCart();
  const delivery = subtotal >= 3000 ? 0 : 60;
  const total = subtotal + delivery;

  if (items.length === 0) {
    return (
      <div className="container section">
        <div className="hero min-h-[40vh] bg-base-200 rounded-2xl">
          <div className="hero-content text-center">
            <div className="max-w-md">
              <div className="text-6xl mb-4">🛒</div>
              <h3 className="text-2xl font-bold mb-2">Your cart is empty</h3>
              <p className="mb-6" style={{ color: "var(--color-text-muted)" }}>Browse our fragrances and add your favorites.</p>
              <Link href="/shop" className="btn btn-primary">Shop Now</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container section">
      <h1 className="mb-6">Shopping Cart</h1>
      <div className="grid gap-8" style={{ gridTemplateColumns: "2fr 1fr" }}>
        {/* Cart items */}
        <div className="flex flex-col gap-4">
          {items.map((i) => (
            <div key={i.productId + (i.variantSize || "")} className="card card-side bg-base-100 shadow-sm border border-base-200 items-center">
              {i.image && (
                <figure className="pl-4 flex-shrink-0">
                  <img src={i.image} alt={i.name} style={{ width: 72, height: 90, objectFit: "cover", borderRadius: 6 }} />
                </figure>
              )}
              <div className="card-body py-4 gap-1">
                <h3 className="card-title text-base">{i.name}</h3>
                {i.variantSize && <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Size: {i.variantSize}</p>}
                <p className="font-semibold" style={{ color: "var(--color-gold-dark)" }}>৳{i.price}</p>
              </div>
              <div className="flex items-center gap-3 pr-4">
                <input
                  type="number"
                  min={1}
                  value={i.quantity}
                  onChange={(e) => updateQty(i.productId, i.variantSize, Number(e.target.value) || 1)}
                  className="input input-bordered input-sm w-16 text-center"
                />
                <span className="font-semibold w-20 text-right">৳{i.price * i.quantity}</span>
                <button
                  onClick={() => removeItem(i.productId, i.variantSize)}
                  className="btn btn-ghost btn-sm text-error"
                  aria-label={`Remove ${i.name}`}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order summary */}
        <div className="card bg-base-100 shadow-sm border border-base-200 h-fit">
          <div className="card-body gap-3">
            <h2 className="card-title">Order Summary</h2>
            <div className="divider my-0" />
            <div className="flex justify-between text-sm"><span>Subtotal</span><span>৳{subtotal}</span></div>
            <div className="flex justify-between text-sm">
              <span>Delivery</span>
              <span>{delivery === 0 ? <span className="badge badge-success badge-sm">Free</span> : `৳${delivery}`}</span>
            </div>
            {delivery > 0 && (
              <div className="alert alert-info py-2 text-xs">
                Add ৳{3000 - subtotal} more for free delivery
              </div>
            )}
            <div className="divider my-0" />
            <div className="flex justify-between font-bold text-lg"><span>Total</span><span>৳{total}</span></div>
            <Link href="/checkout" className="btn btn-primary w-full mt-2">Proceed to Checkout</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
