"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

function getSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !anonKey) return null;
  return createClient(url, anonKey);
}

function normalizePhoneKey(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 10) return "";
  return `phone:${digits.slice(-10)}`;
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"google" | "mobile">("google");
  const [phoneInput, setPhoneInput] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [useDirectPhoneAccount, setUseDirectPhoneAccount] = useState(true);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const completeLoginAndRedirect = (teacherKey: string) => {
    window.localStorage.setItem("paperpilot_teacher_key", teacherKey);
    router.replace("/create");
  };

  useEffect(() => {
    const existingKey = window.localStorage.getItem("paperpilot_teacher_key");
    if (existingKey) {
      router.replace("/create");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setCheckingSession(false);
      return;
    }

    const handleSession = (
      email?: string | null,
      phone?: string | null
    ) => {
      if (email) {
        completeLoginAndRedirect(`email:${email.trim().toLowerCase()}`);
        return true;
      }
      if (phone) {
        const key = normalizePhoneKey(phone);
        if (key) {
          completeLoginAndRedirect(key);
          return true;
        }
      }
      return false;
    };

    supabase.auth.getSession().then(({ data }) => {
      const redirected = handleSession(
        data.session?.user?.email,
        data.session?.user?.phone
      );
      if (!redirected) {
        setCheckingSession(false);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        handleSession(session?.user?.email, session?.user?.phone);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [router]);

  const handleGoogleLogin = async () => {
    setErrorMsg("");
    setInfoMsg("");

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg(
        "Supabase config missing hai. NEXT_PUBLIC_SUPABASE_URL aur NEXT_PUBLIC_SUPABASE_ANON_KEY check karein."
      );
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/login`,
        },
      });
      if (error) throw error;
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Google sign-in start nahi ho paya."
      );
      setLoading(false);
    }
  };

  const handleMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    const phoneKey = normalizePhoneKey(phoneInput);
    if (!phoneKey) {
      setErrorMsg("Please sahi 10-digit mobile number daalein.");
      return;
    }

    if (useDirectPhoneAccount) {
      completeLoginAndRedirect(phoneKey);
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg("Supabase client config missing hai.");
      return;
    }

    const e164Phone = `+91${phoneKey.replace("phone:", "")}`;
    setLoading(true);
    try {
      if (!otpSent) {
        const { error } = await supabase.auth.signInWithOtp({
          phone: e164Phone,
        });
        if (error) throw error;
        setOtpSent(true);
        setInfoMsg(`${e164Phone} par OTP bhej diya gaya hai.`);
      } else {
        const { error } = await supabase.auth.verifyOtp({
          phone: e164Phone,
          token: otpInput.trim(),
          type: "sms",
        });
        if (error) throw error;
        completeLoginAndRedirect(phoneKey);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "SMS OTP mein error aaya. Aap Direct Mobile Account mode use kar sakte hain."
      );
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4 text-white">
        <div className="text-sm font-medium animate-pulse">
          Checking session...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4 text-slate-900 overflow-hidden relative">
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl animate-pulse" />

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white/95 backdrop-blur-md p-7 shadow-2xl border border-white/40 transition-all duration-500">
        <div className="text-center mb-5">
          <Link
            href="/"
            className="inline-block text-2xl font-extrabold tracking-tight text-blue-700"
          >
            PaperPilot AI
          </Link>
          <p className="text-xs text-slate-500 mt-1">
            Google ya Mobile se login karein • Subscription hamesha safe
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode("google");
              setErrorMsg("");
              setInfoMsg("");
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === "google"
                ? "bg-white text-blue-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Google Sign-In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("mobile");
              setErrorMsg("");
              setInfoMsg("");
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === "mobile"
                ? "bg-white text-blue-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Mobile Sign-In
          </button>
        </div>

        {mode === "google" ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white py-3 px-4 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 active:scale-[0.99] transition disabled:opacity-60"
            >
              <span className="text-base font-bold text-blue-600">G</span>
              <span>
                {loading ? "Redirecting to Google..." : "Continue with Google"}
              </span>
            </button>
            <p className="text-[11px] text-center text-slate-500">
              Ek click mein login — koi email link ya rate limit issue nahi.
            </p>
          </div>
        ) : (
          <form onSubmit={handleMobileSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mobile Number (10-digit)
              </label>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="98XXXXXXXX"
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/30 transition"
              />
            </div>

            {!useDirectPhoneAccount && otpSent && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  SMS OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/30 transition"
                />
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={useDirectPhoneAccount}
                onChange={(e) => {
                  setUseDirectPhoneAccount(e.target.checked);
                  setOtpSent(false);
                }}
                className="rounded border-slate-300"
              />
              <span>Instant Mobile Account (without SMS OTP gateway)</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-blue-700 active:scale-[0.99] transition disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : useDirectPhoneAccount
                ? "Continue with Mobile →"
                : otpSent
                ? "Verify OTP & Continue"
                : "Send SMS OTP →"}
            </button>
          </form>
        )}

        {infoMsg && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {infoMsg}
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </div>
        )}
      </div>
    </div>
  );
}