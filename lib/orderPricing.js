export const DELIVERY_CHARGE = 60;
export const FREE_DELIVERY_THRESHOLD = 3000;

export function getDeliveryCharge(subtotal) {
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_CHARGE;
}
