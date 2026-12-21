"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

type AccountStatusResponse = {
  plan?: string;
  status?: string;
  credits?: number | string;
  teacherKey?: string;
};

export default function AccountPage() {
  const [teacherKey, setTeacherKey] = useState<string>("");
  const [statusData, setStatusData] = useState<AccountStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const key = window.localStorage.getItem("paperpilot_teacher_key") || "";
    setTeacherKey(key);

    if (!key) {
      setLoading(false);
      return;
    }

    fetch(`/api/account/status?teacherKey=${encodeURIComponent(key)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Account status load nahi ho paya.");
        return res.json();
      })
      .then((data: AccountStatusResponse) => {
        setStatusData(data);
      })
      .catch((err: unknown) => {
        setErrorMsg(
          err instanceof Error ? err.message : "Status fetch karne mein error aaya."
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleSwitchAccount = () => {
    window.localStorage.removeItem("paperpilot_teacher_key");
    window.location.replace("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-gradient-to-r from-indigo-700 via-blue-700 to-indigo-800 text-white px-6 py-4 shadow-sm print:hidden">
        <div className="mx-auto max-w-4xl flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold">PaperPilot AI Account</h1>
            <p className="text-xs text-blue-100">Subscription & session details</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/create"
              className="rounded-lg bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-medium transition"
            >
              Workspace
            </Link>
            <Link
              href="/"
              className="rounded-lg bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-medium transition"
            >
              Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl w-full flex-1 px-4 py-10">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Account Overview</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {teacherKey ? `Active ID: ${teacherKey}` : "No active teacher session found"}
              </p>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Print Receipt
              </button>
              <button
                type="button"
                onClick={handleSwitchAccount}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Switch Account
              </button>
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading account status...</p>
          ) : !teacherKey ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 flex items-center justify-between gap-4">
              <span>Pehle login karein taaki aapka account aur plan dikh sake.</span>
              <Link
                href="/login"
                className="rounded-lg bg-amber-700 text-white px-3 py-1.5 text-xs font-semibold shrink-0"
              >
                Go to Login
              </Link>
            </div>
          ) : errorMsg ? (
            <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
              {errorMsg}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Plan</p>
                <p className="font-bold text-slate-900 mt-1">
                  {statusData?.plan || "Free / Standard"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Status</p>
                <p className="font-bold text-slate-900 mt-1">
                  {statusData?.status || "Active"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Quota / Credits</p>
                <p className="font-bold text-slate-900 mt-1">
                  {statusData?.credits ?? "—"}
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}