export function normalizeCouponCode(value) {
  if (typeof value !== "string") return "";
  return value.trim().toUpperCase();
}

export function validateCouponDefinition(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Enter valid coupon details.");
  }

  const code = normalizeCouponCode(input?.code);
  const type = input?.type;
  const value = Number(input?.value);

  if (!/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(code)) {
    throw new Error("Use 1–32 letters, numbers, hyphens, or underscores for the code.");
  }
  if (!["percent", "fixed"].includes(type)) {
    throw new Error("Choose a percentage or fixed-amount discount.");
  }
  if (!Number.isInteger(value) || value < 1 || (type === "percent" && value > 100)) {
    throw new Error(type === "percent"
      ? "Percentage discount must be a whole number from 1 to 100."
      : "Fixed discount must be a positive whole number.");
  }
  if (type === "fixed" && value > 1_000_000) {
    throw new Error("Fixed discount cannot exceed ৳1,000,000.");
  }
  if (input.active !== undefined && typeof input.active !== "boolean") {
    throw new Error("Active must be true or false.");
  }

  return { code, type, value, active: input.active ?? true };
}

export function calculateCouponDiscount(coupon, subtotal) {
  if (!coupon || !Number.isFinite(subtotal) || subtotal <= 0) return 0;
  const rawDiscount = coupon.type === "percent"
    ? Math.round((subtotal * coupon.value) / 100)
    : coupon.value;
  return Math.min(subtotal, Math.max(0, rawDiscount));
}
