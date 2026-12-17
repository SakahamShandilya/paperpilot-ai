"use client";

import React from "react";
import Link from "next/link";

export default function CreateHubPage() {
  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-blue-900/20 bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-800 text-white shadow-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-2xl font-extrabold ring-1 ring-white/30">
              P
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight">
                PaperPilot AI
              </span>
              <p className="mt-0.5 text-xs text-blue-100 sm:text-sm">
                Choose how you want to create your question paper
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20 sm:text-sm"
          >
            Back to Home
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-bold text-slate-900 md:text-4xl">
            How Would You Like to Create Your Paper?
          </h1>
          <p className="mt-2 text-sm text-slate-600 md:text-base">
            Select an option below to go directly to that workspace.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* Option 1: AI Topic Generator */}
          <Link
            href="/create/ai"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-blue-500 hover:shadow-lg"
          >
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-lg font-bold text-blue-700">
                01
              </div>
              <p className="mt-6 text-xs font-bold uppercase tracking-wider text-blue-700">
                Option 01
              </p>
              <h2 className="mt-2 text-xl font-bold text-slate-900">
                AI Topic Generator
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Enter topics, chapters, class, and marks so AI can generate a
                structured question paper automatically.
              </p>
            </div>

            <div className="mt-8 inline-flex items-center font-semibold text-blue-700 transition group-hover:translate-x-1">
              Open AI Generator -&gt;
            </div>
          </Link>

          {/* Option 2: Scan Paper to PDF */}
          <Link
            href="/create/scan"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-indigo-500 hover:shadow-lg"
          >
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-lg font-bold text-indigo-700">
                02
              </div>
              <p className="mt-6 text-xs font-bold uppercase tracking-wider text-indigo-700">
                Option 02
              </p>
              <h2 className="mt-2 text-xl font-bold text-slate-900">
                Scan Paper to PDF
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Upload a photo of a printed or handwritten paper and convert it
                into a clean, print-ready PDF.
              </p>
            </div>

            <div className="mt-8 inline-flex items-center font-semibold text-indigo-700 transition group-hover:translate-x-1">
              Open Photo Scanner -&gt;
            </div>
          </Link>

          {/* Option 3: Manual Question Builder (Coming Soon) */}
          <div className="flex flex-col justify-between rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-7 opacity-85">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-200 text-lg font-bold text-slate-600">
                03
              </div>
              <p className="mt-6 text-xs font-bold uppercase tracking-wider text-slate-500">
                Option 03
              </p>
              <h2 className="mt-2 text-xl font-bold text-slate-800">
                Manual Question Builder
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Type and arrange your own questions directly on laptop or phone
                to format into a clean PDF.
              </p>
            </div>

            <div className="mt-8">
              <span className="inline-block rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700">
                Coming Soon
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}