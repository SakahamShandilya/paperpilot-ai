"use client";

import React, { useState } from "react";
import Link from "next/link";

interface HeaderImageData {
  name: string;
  previewUrl: string;
}

function cleanLineText(line: string): string {
  return line
    .replace(/\\_\|/g, "___")
    .replace(/\\_+/g, "______")
    .replace(/\\(?!\s)/g, "")
    .replace(/[*#~|•✦]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function splitTrailingMarks(line: string): { text: string; marks: string } {
  const match = line.match(
    /^(.*?)\s*(?:\[(\d+(?:\.\d+)?)\]|\((\d+(?:\.\d+)?)\))\s*$/
  );
  if (!match) {
    return { text: line, marks: "" };
  }
  const textPart = match[1].trim();
  const marksVal = match[2] || match[3] || "";
  if (!textPart || !marksVal) {
    return { text: line, marks: "" };
  }
  return { text: textPart, marks: `[${marksVal}]` };
}

function renderFormattedPaper(rawText: string, colorfulTheme: boolean) {
  const normalized = rawText.replace(/\r\n/g, "\n");
  const rawLines = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  let inTrueFalseSection = false;
  const blocks: React.ReactNode[] = [];

  rawLines.forEach((rawLine, index) => {
    const cleaned = cleanLineText(rawLine);
    if (!cleaned) return;

    const { text: line, marks: lineMarks } = splitTrailingMarks(cleaned);

    const isHeading =
      /^section\b/i.test(line) ||
      /^part\b/i.test(line) ||
      /^answer key\b/i.test(line) ||
      /^q\.?\s*\d+/i.test(line) ||
      (line.endsWith(":") && line.length < 95);

    if (isHeading) {
      inTrueFalseSection =
        /true\s*\/?\s*false|correct\s*(and|&|\/)\s*incorrect|tick|cross/i.test(
          line
        );

      blocks.push(
        <div
          key={index}
          className={`mt-4 flex items-baseline justify-between gap-4 border-b pb-1 pt-0.5 text-[17px] font-bold leading-[1.45] first:mt-0 ${
            colorfulTheme
              ? "border-lime-600/40 text-blue-950"
              : "border-slate-200 text-slate-950"
          }`}
        >
          <span>{line}</span>
          {lineMarks && (
            <span className="shrink-0 text-[16px] font-bold text-slate-900">
              {lineMarks}
            </span>
          )}
        </div>
      );
      return;
    }

    const hasMultipleOptions =
      /\([a-dA-D]\)/.test(line) &&
      (line.match(/\([a-dA-D]\)/g)?.length || 0) >= 2;

    if (hasMultipleOptions) {
      const normalizedOptions = line
        .replace(/\s*(\([a-dA-D]\))/g, "|||$1")
        .split("|||")
        .map((item) => cleanLineText(item))
        .filter(Boolean);

      if (normalizedOptions.length >= 2) {
        blocks.push(
          <div
            key={index}
            className="mt-1 flex flex-wrap items-baseline gap-x-7 gap-y-1 pl-4 text-[15.5px] font-normal leading-[1.5] text-slate-800"
          >
            {normalizedOptions.map((opt, optIdx) => (
              <span key={optIdx} className="font-normal">
                {opt}
              </span>
            ))}
          </div>
        );
        return;
      }
    }

    const isSingleOption =
      /^\([a-dA-D]\)\s*/.test(line) || /^[a-dA-D]\)\s*/.test(line);

    if (isSingleOption) {
      blocks.push(
        <div
          key={index}
          className="mt-1 flex items-baseline justify-between gap-4 pl-4 text-[15.5px] font-normal leading-[1.5] text-slate-800"
        >
          <span>{line}</span>
          {lineMarks && (
            <span className="shrink-0 text-[15px] font-semibold text-slate-800">
              {lineMarks}
            </span>
          )}
        </div>
      );
      return;
    }

    if (inTrueFalseSection) {
      blocks.push(
        <div
          key={index}
          className="mt-2 flex items-center gap-4 text-[15.5px] font-normal leading-[1.55] text-slate-900"
        >
          <span>{line}</span>
          <span
            aria-label="True or False mark box"
            className="ml-5 inline-block h-5 w-5 shrink-0 rounded-[3px] border-2 border-slate-800 bg-white"
          />
          {lineMarks && (
            <span className="ml-auto shrink-0 text-[15px] font-semibold text-slate-800">
              {lineMarks}
            </span>
          )}
        </div>
      );
      return;
    }

    blocks.push(
      <div
        key={index}
        className="mt-2.5 flex items-baseline justify-between gap-4 text-[15.5px] font-normal leading-[1.55] text-slate-900"
      >
        <span>{line}</span>
        {lineMarks && (
          <span className="shrink-0 text-[15.5px] font-semibold text-slate-900">
            {lineMarks}
          </span>
        )}
      </div>
    );
  });

  return (
    <div className="font-serif text-[15.5px] leading-[1.55] tracking-[0.005em] text-slate-900">
      {blocks}
    </div>
  );
}

export default function TopicGeneratorPage() {
  const [schoolName, setSchoolName] = useState("");
  const [board, setBoard] = useState("CBSE");
  const [className, setClassName] = useState("Class 1");
  const [subject, setSubject] = useState("");
  const [examType, setExamType] = useState("Unit Test");
  const [marks, setMarks] = useState("25");
  const [duration, setDuration] = useState("1 Hour");
  const [topic, setTopic] = useState("");

  const [headerImage, setHeaderImage] = useState<HeaderImageData | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [generatedPaper, setGeneratedPaper] = useState("");

  function handleHeaderImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (headerImage) {
      URL.revokeObjectURL(headerImage.previewUrl);
    }
    setHeaderImage({
      name: file.name,
      previewUrl: URL.createObjectURL(file),
    });
    e.target.value = "";
  }

  function removeHeaderImage() {
    if (headerImage) {
      URL.revokeObjectURL(headerImage.previewUrl);
    }
    setHeaderImage(null);
  }

  async function handleGenerateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim()) {
      setError("Please enter a topic or syllabus chapters first.");
      return;
    }

    setGenerating(true);
    setError("");
    setGeneratedPaper("");

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolName,
          board,
          className,
          subject,
          examType,
          marks,
          duration,
          topic,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Failed to generate question paper.");
      } else {
        setGeneratedPaper(data.paper || data.content || "");
      }
    } catch {
      setError("Network error while generating paper. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  const isColorfulHeader = Boolean(
    headerImage || /bagahar/i.test(schoolName)
  );

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          body {
            background: #ffffff !important;
          }
          .no-print {
            display: none !important;
          }
          .print-sheet {
            box-shadow: none !important;
            border: none !important;
            margin: 0 !important;
            padding: 0 !important;
            max-width: 100% !important;
          }
        }
      `}</style>

      <header className="no-print border-b border-blue-900/20 bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-800 text-white shadow-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-lg font-bold ring-1 ring-white/30">
              01
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight">
                AI Topic Generator
              </span>
              <p className="mt-0.5 text-xs text-blue-100 sm:text-sm">
                Generate structured question papers for Classes 1 to 12 with
                your school header
              </p>
            </div>
          </div>

          <Link
            href="/create"
            className="rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20 sm:text-sm"
          >
            &lt;- All Options
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8">
        <form
          onSubmit={handleGenerateSubmit}
          className="no-print space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
        >
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Paper Details &amp; Topic
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Select Class 1 to 12, upload your exact school header banner if
              needed, and enter your topic.
            </p>
          </div>

          {/* Exact Header Image Uploader */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-800">
                  Exact School Header Banner (Optional)
                </p>
                <p className="text-xs text-slate-500">
                  Upload your school header image so it stays unchanged at the
                  top of the paper.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer rounded-lg bg-indigo-700 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-800">
                  {headerImage ? "Change Header Image" : "Upload Header Image"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleHeaderImageChange}
                    className="hidden"
                  />
                </label>
                {headerImage && (
                  <button
                    type="button"
                    onClick={removeHeaderImage}
                    className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            {headerImage && (
              <div className="mt-3 overflow-hidden rounded-lg border border-slate-300 bg-white p-2">
                <img
                  src={headerImage.previewUrl}
                  alt={headerImage.name}
                  className="max-h-36 w-full object-contain"
                />
              </div>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                School Name
              </label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="e.g. Government Primary School, Bagahar"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Board
              </label>
              <select
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="State Board">State Board</option>
                <option value="HPBOSE">HPBOSE</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Class (1st to 12th)
              </label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="Class 1">Class 1</option>
                <option value="Class 2">Class 2</option>
                <option value="Class 3">Class 3</option>
                <option value="Class 4">Class 4</option>
                <option value="Class 5">Class 5</option>
                <option value="Class 6">Class 6</option>
                <option value="Class 7">Class 7</option>
                <option value="Class 8">Class 8</option>
                <option value="Class 9">Class 9</option>
                <option value="Class 10">Class 10</option>
                <option value="Class 11">Class 11</option>
                <option value="Class 12">Class 12</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Science / Mathematics / Computer"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Exam / Unit Type
              </label>
              <input
                type="text"
                value={examType}
                onChange={(e) => setExamType(e.target.value)}
                placeholder="e.g. Unit Test / FA-III / Half Yearly"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Time &amp; Maximum Marks
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="Time (e.g. 1 Hour)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={marks}
                  onChange={(e) => setMarks(e.target.value)}
                  placeholder="MM (e.g. 25)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700">
                Topic / Syllabus Chapters
              </label>
              <textarea
                rows={3}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Enter topic or chapter names..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={generating}
            className="w-full rounded-xl bg-blue-700 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
          >
            {generating ? "Generating Question Paper..." : "Generate Question Paper"}
          </button>
        </form>

        {generatedPaper && (
          <section className="print-sheet mx-auto mt-8 w-full max-w-[210mm] rounded-xl border border-slate-300 bg-white p-5 shadow-md sm:p-8">
            <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <span className="text-sm font-bold text-slate-800">
                A4 Paper Preview
              </span>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-bold text-white transition hover:bg-blue-800"
              >
                Print / Save Clean PDF
              </button>
            </div>

            {/* Live editable bar for Exam, Class, Subject, Time, MM */}
            <div className="no-print mb-4 grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Exam
                </label>
                <input
                  type="text"
                  value={examType}
                  onChange={(e) => setExamType(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Class
                </label>
                <input
                  type="text"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Time
                </label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  MM
                </label>
                <input
                  type="text"
                  value={marks}
                  onChange={(e) => setMarks(e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                />
              </div>
            </div>

            <div
              className={`w-full overflow-hidden rounded-xl ${
                isColorfulHeader
                  ? "border-2 border-lime-600 bg-white p-4"
                  : "border border-slate-300 bg-white p-4"
              }`}
            >
              {headerImage ? (
                <div className="relative w-full">
                  <img
                    src={headerImage.previewUrl}
                    alt={headerImage.name}
                    className="block w-full rounded-lg object-contain"
                  />
                </div>
              ) : (
                <div className="w-full text-center">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-600">
                    {board} Examination
                  </p>
                  <h2 className="mt-1 text-xl font-extrabold uppercase tracking-wide text-slate-950">
                    {schoolName.trim() || "School Examination Paper"}
                  </h2>
                  <p className="mt-1 text-sm font-bold text-slate-800">
                    {examType}
                    {subject.trim() ? ` | Subject: ${subject.trim()}` : ""}
                    {className ? ` | ${className}` : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between border-t border-slate-200 pt-2 text-xs font-bold text-slate-800 sm:text-sm">
                    <span>{duration ? `Time: ${duration}` : ""}</span>
                    <span>{marks ? `MM: ${marks}` : ""}</span>
                  </div>
                </div>
              )}

              <div
                className={`mt-4 w-full pt-3 ${
                  isColorfulHeader
                    ? "border-t-2 border-lime-600"
                    : "border-t border-slate-300"
                }`}
              >
                {renderFormattedPaper(generatedPaper, isColorfulHeader)}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}