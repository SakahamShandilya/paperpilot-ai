import { createClient } from "@supabase/supabase-js";

const DAILY_FREE_LIMIT = 3;

export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !key) {
    throw new Error(
      "Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY) are missing."
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

function getTodayDateIST(): string {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });
}

export interface QuotaCheckResult {
  allowed: boolean;
  planType: "free" | "monthly" | "yearly";
  dailyCount: number;
  remaining: number;
  limit: number;
}

export async function checkAndConsumeQuota(
  teacherKey: string
): Promise<QuotaCheckResult> {
  const supabase = getSupabaseAdmin();
  const today = getTodayDateIST();

  const { data: existing, error: fetchError } = await supabase
    .from("teacher_subscriptions")
    .select("*")
    .eq("teacher_key", teacherKey)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Database error while checking quota: ${fetchError.message}`);
  }

  // Naya teacher: pehla paper allow karo (count = 1)
  if (!existing) {
    const { error: insertError } = await supabase
      .from("teacher_subscriptions")
      .insert({
        teacher_key: teacherKey,
        plan_type: "free",
        daily_count: 1,
        last_reset_date: today,
      });

    if (insertError) {
      throw new Error(`Database error while creating user quota: ${insertError.message}`);
    }

    return {
      allowed: true,
      planType: "free",
      dailyCount: 1,
      remaining: DAILY_FREE_LIMIT - 1,
      limit: DAILY_FREE_LIMIT,
    };
  }

  // Check if Paid plan is active
  const isPaidPlan =
    existing.plan_type === "monthly" || existing.plan_type === "yearly";
  const isPlanActive =
    isPaidPlan &&
    existing.plan_expires_at &&
    new Date(existing.plan_expires_at) > new Date();

  if (isPlanActive) {
    return {
      allowed: true,
      planType: existing.plan_type,
      dailyCount: existing.daily_count ?? 0,
      remaining: 9999,
      limit: 9999,
    };
  }

  // Free plan: date badal gayi ho to count reset karo
  const lastReset = existing.last_reset_date;
  const currentCount = lastReset === today ? Number(existing.daily_count || 0) : 0;

  if (currentCount >= DAILY_FREE_LIMIT) {
    return {
      allowed: false,
      planType: "free",
      dailyCount: currentCount,
      remaining: 0,
      limit: DAILY_FREE_LIMIT,
    };
  }

  const nextCount = currentCount + 1;
  const { error: updateError } = await supabase
    .from("teacher_subscriptions")
    .update({
      daily_count: nextCount,
      last_reset_date: today,
      updated_at: new Date().toISOString(),
    })
    .eq("teacher_key", teacherKey);

  if (updateError) {
    throw new Error(`Database error while updating quota: ${updateError.message}`);
  }

  return {
    allowed: true,
    planType: "free",
    dailyCount: nextCount,
    remaining: DAILY_FREE_LIMIT - nextCount,
    limit: DAILY_FREE_LIMIT,
  };
}