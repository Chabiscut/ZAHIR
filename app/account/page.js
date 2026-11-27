import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import User from "@/models/User";
import SignOutButton from "@/components/SignOutButton";
import ManualPaymentPanel from "@/components/ManualPaymentPanel";
import { getPaymentInstructions, isManualPaymentMethod } from "@/lib/paymentInstructions";

const ORDER_STEPS = [
  { status: "pending", label: "Order placed" },
  { status: "confirmed", label: "Confirmed" },
  { status: "processing", label: "Preparing your order" },
  { status: "shipped", label: "On the way" },
  { status: "delivered", label: "Delivered" },
];

const ORDER_STATUS_LABELS = {
  pending: "Awaiting confirmation",
  confirmed: "Confirmed",
  processing: "Preparing your order",
  shipped: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const PAYMENT_STATUS_LABELS = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

const PAYMENT_METHOD_LABELS = {
  cod: "Cash on delivery",
  bkash: "bKash",
  nagad: "Nagad",
  bank_transfer: "Bank transfer",
  gateway: "Online payment",
};

function formatCurrency(amount) {
  return `৳${Number(amount || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;
}

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return {
    dateTime: date.toISOString(),
    label: date.toLocaleString("en-BD", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
  };
}

function OrderProgress({ order }) {
  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  const isCancelled = order.orderStatus === "cancelled";
  const currentStep = ORDER_STEPS.findIndex(({ status }) => status === order.orderStatus);
  const completedThrough = isCancelled
    ? Math.max(
      0,
      ...history
        .filter((entry) => entry.status !== "cancelled")
        .map((entry) => ORDER_STEPS.findIndex(({ status }) => status === entry.status))
        .filter((index) => index >= 0)
    )
    : currentStep;
  const cancellation = history.find((entry) => entry.status === "cancelled");
  const cancelledDate = cancellation ? formatDate(cancellation.at) : null;

  return (
    <div className="account-order-progress">
      <h3>Order progress</h3>
      {isCancelled && (
        <p className="account-order-cancelled">
          This order was cancelled{cancelledDate ? ` on ${cancelledDate.label}` : ""}.
        </p>
      )}
      <ol className="account-order-timeline" aria-label="Order status progress">
        {ORDER_STEPS.map(({ status, label }, index) => {
          const event = history.find((entry) => entry.status === status);
          const date = formatDate(event?.at || (status === "pending" ? order.createdAt : null));
          const isComplete = index <= completedThrough;
          const isCurrent = !isCancelled && status === order.orderStatus;

          return (
            <li
              className={`account-order-timeline-step${isComplete ? " is-complete" : ""}${isCurrent ? " is-current" : ""}`}
              key={status}
              aria-current={isCurrent ? "step" : undefined}
            >
              <span className="account-order-timeline-marker" aria-hidden="true">
                {isComplete ? "✓" : index + 1}
              </span>
              <div className="account-order-timeline-copy">
                <strong>{label}</strong>
                {date && <time dateTime={date.dateTime}>{date.label}</time>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function OrderCard({ order, paymentInstructions }) {
  const placedDate = formatDate(order.createdAt);
  const statusLabel = ORDER_STATUS_LABELS[order.orderStatus] || order.orderStatus;
  const paymentStatus = PAYMENT_STATUS_LABELS[order.paymentStatus] || order.paymentStatus;
  const paymentMethod = PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod;
  const canSubmitPaymentReference = isManualPaymentMethod(order.paymentMethod)
    && ["pending", "failed"].includes(order.paymentStatus)
    && order.orderStatus !== "cancelled";

  return (
    <article className="account-order-card">
      <header className="account-order-header">
        <div>
          <span className="account-order-eyebrow">Order</span>
          <h3>{order.orderNumber}</h3>
          {placedDate && <time dateTime={placedDate.dateTime}>Placed {placedDate.label}</time>}
        </div>
        <span className={`account-order-status account-order-status-${order.orderStatus}`}>
          {statusLabel}
        </span>
      </header>

      <div className="account-order-details">
        <div className="account-order-items">
          <h4>Items</h4>
          {order.items?.length ? (
            <ul>
              {order.items.map((item, index) => (
                <li key={`${item.productSnapshot?.slug || item.product || "item"}-${index}`}>
                  <div>
                    <strong>{item.productSnapshot?.name || "Product details unavailable"}</strong>
                    <span>
                      {[
                        item.variantSize,
                        `Qty ${item.quantity}`,
                      ].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  <span>{formatCurrency(item.unitPrice)} each</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Item details are unavailable for this order.</p>
          )}
        </div>
        <dl className="account-order-payment">
          <div><dt>Payment method</dt><dd>{paymentMethod}</dd></div>
          <div><dt>Payment status</dt><dd>{paymentStatus}</dd></div>
          <div className="account-order-total"><dt>Order total</dt><dd>{formatCurrency(order.total)}</dd></div>
        </dl>
      </div>

      <OrderProgress order={order} />
      {canSubmitPaymentReference && (
        <ManualPaymentPanel
          orderNumber={order.orderNumber}
          paymentMethod={order.paymentMethod}
          amount={order.total}
          instructions={paymentInstructions}
          initialReference={order.paymentReference || ""}
          initiallySubmitted={Boolean(order.paymentReferenceSubmittedAt)}
          submittedAt={order.paymentReferenceSubmittedAt}
        />
      )}
    </article>
  );
}

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/login?callbackUrl=/account");

  await connectDB();
  const paymentInstructions = getPaymentInstructions();
  const dbUser = await User.findOne({ email: session.user.email.trim().toLowerCase() })
    .select("_id")
    .lean();
  const orders = dbUser
    ? await Order.find({ user: dbUser._id })
      .select("orderNumber createdAt orderStatus paymentStatus paymentMethod paymentReference paymentReferenceSubmittedAt total items statusHistory")
      .sort({ createdAt: -1 })
      .lean()
    : [];

  return (
    <div className="container section">
      <h1>My Account</h1>
      <div className="account-profile">
        {session.user.image ? (
          <img
            className="account-profile-image"
            src={session.user.image}
            alt={`${session.user.name || "Your"} profile`}
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="account-profile-image account-profile-fallback" aria-hidden="true">
            {(session.user.name || session.user.email || "U").slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="account-profile-details">
          <h2>{session.user.name || "ZAHIR customer"}</h2>
          <p>{session.user.email}</p>
          <p><strong>Account type:</strong> {session.user.role}</p>
        </div>
        <SignOutButton />
      </div>
      <section className="account-orders" aria-labelledby="account-orders-heading">
        <div className="account-orders-heading">
          <div>
            <span className="account-order-eyebrow">Your purchases</span>
            <h2 id="account-orders-heading">Order history</h2>
          </div>
          <p>Check the latest status and details for your orders.</p>
        </div>
        {orders.length === 0 ? (
          <div className="account-order-empty">
            <h3>No orders yet</h3>
            <p>Your orders and their delivery updates will appear here.</p>
            <Link href="/shop" className="btn btn-primary">Explore fragrances</Link>
          </div>
        ) : (
          <div className="account-order-list">
            {orders.map((order) => (
              <OrderCard key={String(order._id)} order={order} paymentInstructions={paymentInstructions} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
