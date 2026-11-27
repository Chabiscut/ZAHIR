import { NextResponse } from "next/server";
import { getPaymentInstructions } from "@/lib/paymentInstructions";

export async function GET() {
  return NextResponse.json(getPaymentInstructions());
}
