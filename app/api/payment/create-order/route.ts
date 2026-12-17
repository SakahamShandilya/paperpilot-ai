import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getSupabaseAdmin } from "@/lib/quota";

const PLAN_PRICES_INR: Record<"monthly" | "yearly", number> = {
  monthly: 200,
  yearly: 2000,
};

export async function POST(req: NextRequest) {
  try {
    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          error:
            "Razorpay keys missing hain. .env.local aur Vercel mein NEXT_PUBLIC_RAZORPAY_KEY_ID aur RAZORPAY_KEY_SECRET daalein.",
        },
        { status: 500 }
      );
    }

    const body = await req.json();
    const planType: "monthly" | "yearly" =
      body?.planType === "yearly" ? "yearly" : "monthly";
    const teacherKey = String(body?.teacherKey || "").trim();

    if (!teacherKey) {
      return NextResponse.json(
        { error: "teacherKey missing hai." },
        { status: 400 }
      );
    }

    const amountInr = PLAN_PRICES_INR[planType];
    const amountPaise = amountInr * 100;
    const receiptId = `pp_${planType}_${Date.now()}_${crypto
      .randomBytes(3)
      .toString("hex")}`;

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    const rzRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: receiptId,
        notes: {
          teacher_key: teacherKey,
          plan_type: planType,
        },
      }),
    });

    const rzData = await rzRes.json();

    if (!rzRes.ok || !rzData?.id) {
      return NextResponse.json(
        {
          error:
            rzData?.error?.description ||
            "Razorpay order create karne mein error aaya.",
        },
        { status: 500 }
      );
    }

    const supabase = getSupabaseAdmin();
    await supabase.from("payment_orders").insert({
      teacher_key: teacherKey,
      plan_type: planType,
      amount_inr: amountInr,
      gateway_order_id: rzData.id,
      status: "created",
    });

    return NextResponse.json({
      orderId: rzData.id,
      amount: rzData.amount,
      currency: rzData.currency,
      planType,
      amountInr,
      keyId,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to create payment order.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}