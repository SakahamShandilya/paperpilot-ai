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

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Jab user email ke "Sign in" link par click karke wapas aaye,
  // to automatically session detect karke teacher_key save karein aur /create par bhejein.
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setCheckingSession(false);
      return;
    }

    const handleUserSession = (userEmail: string | undefined) => {
      if (userEmail) {
        window.localStorage.setItem(
          "paperpilot_teacher_key",
          `email:${userEmail.trim().toLowerCase()}`
        );
        router.replace("/create");
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user?.email) {
        handleUserSession(data.session.user.email);
      } else {
        setCheckingSession(false);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user?.email) {
          handleUserSession(session.user.email);
        }
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [router]);

  const handleSendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMsg("Please sahi Email address daalein.");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg(
        "NEXT_PUBLIC_SUPABASE_ANON_KEY missing hai. .env.local mein add karke server restart karein."
      );
      return;
    }

    setLoading(true);
    try {
      const redirectUrl = `${window.location.origin}/login`;
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) throw error;
      setSent(true);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Sign-in link bhejne mein error aaya."
      );
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4 text-white">
        <div className="text-sm font-medium animate-pulse">
          Checking login status...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4 text-slate-900 overflow-hidden relative">
      {/* Animated Background Glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl animate-pulse" />

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white/95 backdrop-blur-md p-7 shadow-2xl border border-white/40 transition-all duration-500">
        <div className="text-center mb-6">
          <Link
            href="/"
            className="inline-block text-2xl font-extrabold tracking-tight text-blue-700"
          >
            PaperPilot AI
          </Link>
          <p className="text-xs text-slate-500 mt-1">
            Secure Teacher Login • Aapki subscription & papers hamesha safe
          </p>
        </div>

        {!sent ? (
          <form onSubmit={handleSendMagicLink} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teacher@school.com"
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/30 transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-blue-700 active:scale-[0.99] transition disabled:opacity-60"
            >
              {loading ? "Link bhej rahe hain..." : "Send Sign-in Link →"}
            </button>
          </form>
        ) : (
          <div className="text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl font-bold">
              ✓
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900">
                Apna Email Inbox Check Karein
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Humne <strong className="text-slate-900">{email}</strong> par ek
                secure <strong>Sign-in link</strong> bhej diya hai. Us link par
                click karte hi aap automatically login ho jaayenge.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSent(false);
                setErrorMsg("");
              }}
              className="w-full rounded-xl border border-slate-300 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              ← Doosra email daalein / Dobara bhejein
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