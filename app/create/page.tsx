"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

export default function CreatePaperHubPage() {
  const [teacherKey, setTeacherKey] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("paperpilot_teacher_key");
      setTeacherKey(saved && saved.trim() ? saved.trim() : null);
    } catch {
      setTeacherKey(null);
    } finally {
      setReady(true);
    }
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-600">
        Workspace load ho raha hai...
      </div>
    );
  }

  if (!teacherKey) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Login Required</h2>
          <p className="text-sm text-slate-600">
            Workspace kholne ke liye pehle mobile number ya Google se login karein.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-semibold"
          >
            Go to Login →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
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
              <p className="text-xs text-blue-100">Logged in: {teacherKey}</p>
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
              href="/"
              className="rounded-lg bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs sm:text-sm font-medium transition"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl w-full flex-1 px-4 sm:px-6 py-12 flex flex-col items-center justify-center">
        <div className="text-center max-w-2xl mb-10 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            How Would You Like to Create Your Paper?
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Select an option below to go directly to that workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between">
            <div className="space-y-4">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 font-bold text-sm flex items-center justify-center">
                01
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                  Option 01
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  AI Topic Generator
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Enter topics, chapters, class, and marks so AI can generate a
                  structured question paper automatically.
                </p>
              </div>
            </div>
            <div className="pt-6">
              <Link
                href="/create/ai"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                <span>Open AI Generator</span>
                <span aria-hidden="true">-&gt;</span>
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between">
            <div className="space-y-4">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 font-bold text-sm flex items-center justify-center">
                02
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                  Option 02
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  Scan Paper to PDF
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Upload a photo of a printed or handwritten paper and convert it
                  into a clean, print-ready PDF.
                </p>
              </div>
            </div>
            <div className="pt-6">
              <Link
                href="/create/scan"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                <span>Open Photo Scanner</span>
                <span aria-hidden="true">-&gt;</span>
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between">
            <div className="space-y-4">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 font-bold text-sm flex items-center justify-center">
                03
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                  Option 03
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  Manual Question Builder
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Type and arrange your own questions directly on laptop or phone
                  to format into a clean PDF.
                </p>
              </div>
            </div>
            <div className="pt-6">
              <Link
                href="/create/manual"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                <span>Open Manual Builder</span>
                <span aria-hidden="true">-&gt;</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}