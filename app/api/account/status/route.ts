import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/quota";

export async function GET(req: NextRequest) {
  try {
    const teacherKey = req.nextUrl.searchParams.get("teacherKey")?.trim();
    if (!teacherKey) {
      return NextResponse.json(
        { error: "teacherKey missing hai." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: sub, error: subErr } = await supabase
      .from("teacher_subscriptions")
      .select("*")
      .eq("teacher_key", teacherKey)
      .maybeSingle();

    if (subErr) {
      return NextResponse.json({ error: subErr.message }, { status: 500 });
    }

    const { data: payments } = await supabase
      .from("payment_orders")
      .select(
        "plan_type, amount_inr, gateway_order_id, gateway_payment_id, status, paid_at, created_at"
      )
      .eq("teacher_key", teacherKey)
      .order("created_at", { ascending: false })
      .limit(10);

    const now = new Date();
    const isPaidActive =
      sub &&
      (sub.plan_type === "monthly" || sub.plan_type === "yearly") &&
      sub.plan_expires_at &&
      new Date(sub.plan_expires_at) > now;

    return NextResponse.json({
      teacherKey,
      planType: isPaidActive ? sub.plan_type : "free",
      planExpiresAt: isPaidActive ? sub.plan_expires_at : null,
      dailyCount: sub?.daily_count || 0,
      isActive: Boolean(isPaidActive),
      payments: payments || [],
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch account status.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}