"use client";

import React from "react";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Header Bar */}
      <header className="bg-gradient-to-r from-indigo-700 via-blue-700 to-indigo-800 text-white px-6 py-4 shadow-sm">
        <div className="mx-auto max-w-6xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-white/15 flex items-center justify-center font-bold text-lg">
              P
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-semibold leading-tight">
                PaperPilot AI
              </h1>
              <p className="text-xs text-blue-100">
                Smart Question Paper Generator & Scanner
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/account"
              className="rounded-lg bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs sm:text-sm font-medium transition"
            >
              Account
            </Link>
            <Link
              href="/login"
              className="rounded-lg bg-white text-indigo-800 hover:bg-blue-50 px-4 py-1.5 text-xs sm:text-sm font-semibold transition"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero / Get Started Section */}
      <main className="mx-auto max-w-6xl w-full flex-1 px-4 sm:px-6 py-12 flex flex-col items-center justify-center text-center space-y-6">
        <div className="space-y-2 max-w-2xl">
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Create & Scan Question Papers in Seconds
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Login with your email & OTP to keep your account and subscription safe
            across devices.
          </p>
        </div>

        <Link
          href="/login"
          className="rounded-xl bg-blue-600 hover:bg-blue-700 px-6 py-3 text-sm sm:text-base font-semibold text-white shadow-md transition"
        >
          Get Started →
        </Link>
      </main>
    </div>
  );
}