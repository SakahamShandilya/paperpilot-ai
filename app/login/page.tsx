"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

function getSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  if (!url || !anonKey) return null;
  return createClient(url, anonKey);
}

function normalizePhoneKey(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 10) return "";
  return `phone:${digits.slice(-10)}`;
}

export default function LoginPage() {
  const [mode, setMode] = useState<"mobile" | "google">("mobile");
  const [phoneInput, setPhoneInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const hasAuthCallback =
      typeof window !== "undefined" &&
      (window.location.hash.includes("access_token") ||
        window.location.search.includes("code="));

    if (!hasAuthCallback) return;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        const email = data.session?.user?.email;
        if (email) {
          window.localStorage.setItem(
            "paperpilot_teacher_key",
            `email:${email.trim().toLowerCase()}`
          );
          window.location.replace("/create");
        }
      })
      .catch(() => {
        if (active) {
          setErrorMsg("Session verify nahi ho paya. Mobile login try karein.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleGoogleLogin = async () => {
    setErrorMsg("");
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg("Supabase config missing hai.");
      return;
    }

    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}/login`;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: true },
      });

      if (error) throw error;
      if (!data?.url) {
        throw new Error(
          "Google OAuth URL nahi mila. Supabase Google provider check karein."
        );
      }

      window.location.assign(data.url);
    } catch (err: unknown) {
      setLoading(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Google login abhi Supabase mein enabled nahi hai."
      );
    }
  };

  const handleMobileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const phoneKey = normalizePhoneKey(phoneInput);
    if (!phoneKey) {
      setErrorMsg("Please sahi 10-digit mobile number daalein.");
      return;
    }

    setLoading(true);
    try {
      window.localStorage.setItem("paperpilot_teacher_key", phoneKey);
      window.location.replace("/create");
    } catch {
      setLoading(false);
      setErrorMsg("Browser storage block hai. Normal tab mein try karein.");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4 text-slate-900 overflow-hidden relative">
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white/95 backdrop-blur-md p-7 shadow-2xl border border-white/40">
        <div className="text-center mb-5">
          <Link
            href="/"
            className="inline-block text-2xl font-extrabold tracking-tight text-blue-700"
          >
            PaperPilot AI
          </Link>
          <p className="text-xs text-slate-500 mt-1">
            Mobile ya Google se login karein • Subscription hamesha safe
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode("mobile");
              setErrorMsg("");
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === "mobile"
                ? "bg-white text-blue-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Mobile Sign-In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("google");
              setErrorMsg("");
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === "google"
                ? "bg-white text-blue-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Google Sign-In
          </button>
        </div>

        {mode === "mobile" ? (
          <form onSubmit={handleMobileSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mobile Number (10-digit)
              </label>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="98XXXXXXXX"
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/30 transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-blue-700 active:scale-[0.99] transition disabled:opacity-60"
            >
              {loading ? "Opening workspace..." : "Continue with Mobile →"}
            </button>
          </form>
        ) : (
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