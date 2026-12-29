"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

export default function CreateGatewayPage() {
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
            Aage badhne ke liye mobile number ya Google se login karein.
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
        <div className="mx-auto max-w-5xl flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold">PaperPilot AI</h1>
            <p className="text-xs text-blue-100">Active: {teacherKey}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/account"
              className="rounded-lg bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs sm:text-sm font-medium"
            >
              Account
            </Link>
            <Link
              href="/"
              className="rounded-lg bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs sm:text-sm font-medium"
            >
              Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl w-full flex-1 px-4 py-12 flex flex-col items-center justify-center">
        <div className="text-center max-w-xl mb-10 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Kya Shuru Karna Hai?
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Teachers ke liye paper studio ya students ke liye syllabus practice.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
          <Link
            href="/create/hub"
            className="group bg-white rounded-2xl border border-slate-200 p-7 shadow-sm hover:shadow-md hover:border-blue-400 transition flex flex-col justify-between"
          >
            <div className="space-y-3">
              <span className="inline-block rounded-lg bg-blue-50 text-blue-700 text-xs font-bold px-2.5 py-1">
                MODE 01
              </span>
              <h3 className="text-xl font-bold text-slate-900">
                Create Question Paper
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                AI Topic Generator, Scan Paper to PDF, aur Manual Question Builder
                (3 options).
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 group-hover:translate-x-0.5 transition">
              Open 3 Options →
            </span>
          </Link>

          <Link
            href="/create/test"
            className="group bg-white rounded-2xl border border-slate-200 p-7 shadow-sm hover:shadow-md hover:border-emerald-400 transition flex flex-col justify-between"
          >
            <div className="space-y-3">
              <span className="inline-block rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-1">
                MODE 02
              </span>
              <h3 className="text-xl font-bold text-slate-900">
                Test Yourself
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                CBSE / Standard / Subject aur apna syllabus daalein — AI sirf
                usi syllabus se paper aur self-test banayega.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 group-hover:translate-x-0.5 transition">
              Start Syllabus Test →
            </span>
          </Link>
        </div>
      </main>
    </div>
  );
}