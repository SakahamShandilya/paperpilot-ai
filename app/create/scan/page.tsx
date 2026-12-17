"use client";

import React, { useState } from "react";
import Link from "next/link";

interface SelectedPhoto {
  id: string;
  name: string;
  mimeType: string;
  base64: string;
  previewUrl: string;
}

interface HeaderImageData {
  name: string;
  previewUrl: string;
}

interface ScannedMeta {
  schoolName?: string;
  address?: string;
  exam?: string;
  subject?: string;
  className?: string;
  marks?: string;
  duration?: string;
  instructions?: string[];
}

function cleanLineText(line: string, keepPipe = false): string {
  const step1 = line
    .replace(/\\_\|/g, "___")
    .replace(/\\_+/g, "______")
    .replace(/\\(?!\s)/g, "")
    .replace(/PAPER_BODY_(START|END)/gi, "")
    .replace(/\[\[[A-Z_]+\]\]/gi, "");

  const step2 = keepPipe
    ? step1.replace(/[*#~•✦]/g, "")
    : step1.replace(/[*#~|•✦]/g, "");

  return step2.replace(/\s{2,}/g, " ").trim();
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

  let inMatchSection = false;
  let inTrueFalseSection = false;

  const blocks: React.ReactNode[] = [];
  let matchPairs: Array<{ left: string; right: string }> = [];
  let matchHeadingKey = "";

  function flushMatchPairs() {
    if (matchPairs.length === 0) return;
    blocks.push(
      <div
        key={`match-grid-${matchHeadingKey}-${blocks.length}`}
        className={`mt-2.5 mb-3 rounded-lg border p-3.5 ${
          colorfulTheme
            ? "border-emerald-200 bg-emerald-50/20"
            : "border-slate-200 bg-slate-50/50"
        }`}
      >
        <div className="mb-2 grid grid-cols-2 gap-10 border-b border-slate-300 pb-1 text-[15px] font-bold text-slate-900">
          <span>Column A</span>
          <span>Column B</span>
        </div>
        <div className="space-y-2">
          {matchPairs.map((pair, idx) => (
            <div
              key={idx}
              className="grid grid-cols-2 items-baseline gap-10 text-[15.5px] leading-[1.55] text-slate-900"
            >
              <span className="font-normal">{pair.left}</span>
              <span className="font-normal">{pair.right}</span>
            </div>
          ))}
        </div>
      </div>
    );
    matchPairs = [];
  }

  rawLines.forEach((rawLine, index) => {
    const hasMatchPipe = rawLine.includes("||");
    const cleaned = cleanLineText(rawLine, hasMatchPipe);
    if (!cleaned) return;

    if (hasMatchPipe) {
      const parts = cleaned.split("||").map((p) => p.trim());
      if (parts.length >= 2) {
        matchPairs.push({
          left: cleanLineText(parts[0], false),
          right: cleanLineText(parts.slice(1).join(" "), false),
        });
        return;
      }
    }

    flushMatchPairs();

    const { text: line, marks: lineMarks } = splitTrailingMarks(
      cleanLineText(cleaned, true)
    );

    const isHeading =
      /^section\b/i.test(line) ||
      /^part\b/i.test(line) ||
      /^answer key\b/i.test(line) ||
      /^q\.?\s*\d+/i.test(line) ||
      (line.endsWith(":") && line.length < 95);

    if (isHeading) {
      inMatchSection = /match/i.test(line);
      inTrueFalseSection =
        /true\s*\/?\s*false|correct\s*(and|&|\/)\s*incorrect|tick|cross/i.test(
          line
        );
      matchHeadingKey = `h-${index}`;

      blocks.push(
        <div
          key={index}
          className={`mt-4 flex items-baseline justify-between gap-4 border-b pb-1 pt-0.5 text-[17px] font-bold leading-[1.45] first:mt-0 ${
            colorfulTheme
              ? "border-lime-600/40 text-blue-950"
              : "border-slate-200 text-slate-950"
          }`}
        >
          <span>{cleanLineText(line, false)}</span>
          {lineMarks && (
            <span className="shrink-0 text-[16px] font-bold text-slate-900">
              {lineMarks}
            </span>
          )}
        </div>
      );
      return;
    }

    if (inMatchSection) {
      blocks.push(
        <div
          key={index}
          className="mt-2 flex items-baseline justify-between gap-10 text-[15.5px] font-normal leading-[1.55] text-slate-900"
        >
          <span>{cleanLineText(line, false)}</span>
          {lineMarks && (
            <span className="shrink-0 text-[15.5px] font-semibold text-slate-900">
              {lineMarks}
            </span>
          )}
        </div>
      );
      return;
    }

    const hasMultipleOptions =
      /\([a-dA-D]\)/.test(line) &&
      (line.includes("|") || (line.match(/\([a-dA-D]\)/g)?.length || 0) >= 2);

    if (hasMultipleOptions) {
      const normalizedOptions = line
        .replace(/\|/g, " ")
        .replace(/\s*(\([a-dA-D]\))/g, "|||$1")
        .split("|||")
        .map((item) => cleanLineText(item, false))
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
          <span>{cleanLineText(line, false)}</span>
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
      const cleanedStatement = cleanLineText(
        line.replace(
          /mark\s*\(?[^)]*\)?\s*on\s*the\s*correct\s*statement\s*and\s*\(?[^)]*\)?\s*for\s*incorrect\s*statement\.?/i,
          ""
        ),
        false
      );

      const isSubQuestion =
        /^(?:[ivx]+\.|[0-9]+\.)/i.test(cleanedStatement) ||
        cleanedStatement.length > 12;

      blocks.push(
        <div
          key={index}
          className="mt-2 flex items-center gap-4 text-[15.5px] font-normal leading-[1.55] text-slate-900"
        >
          <span>{cleanedStatement || cleanLineText(line, false)}</span>
          {isSubQuestion && (
            <span
              aria-label="True or False mark box"
              className="ml-5 inline-block h-5 w-5 shrink-0 rounded-[3px] border-2 border-slate-800 bg-white"
            />
          )}
          {lineMarks && (
            <span className="ml-auto shrink-0 text-[15px] font-semibold text-slate-800">
              {lineMarks}
            </span>
          )}
        </div>
      );
      return;
    }

    const showMarks =
      lineMarks && !/^(?:[ivx]+)\.\s+/i.test(cleanLineText(line, false));

    blocks.push(
      <div
        key={index}
        className="mt-2.5 flex items-baseline justify-between gap-4 text-[15.5px] font-normal leading-[1.55] text-slate-900"
      >
        <span>{cleanLineText(line, false)}</span>
        {showMarks && (
          <span className="shrink-0 text-[15.5px] font-semibold text-slate-900">
            {lineMarks}
          </span>
        )}
      </div>
    );
  });

  flushMatchPairs();

  return (
    <div className="font-serif text-[15.5px] leading-[1.55] tracking-[0.005em] text-slate-900">
      {blocks}
    </div>
  );
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64Part = result.split(",")[1];
      if (!base64Part) {
        reject(new Error("Invalid image data."));
        return;
      }
      resolve(base64Part);
    };
    reader.onerror = () => reject(new Error("Error reading image file."));
    reader.readAsDataURL(file);
  });
}

export default function ScanPaperPage() {
  const [schoolName, setSchoolName] = useState("");
  const [className, setClassName] = useState("");
  const [subject, setSubject] = useState("");
  const [exam, setExam] = useState("");
  const [marks, setMarks] = useState("");
  const [duration, setDuration] = useState("");

  const [headerImage, setHeaderImage] = useState<HeaderImageData | null>(null);
  const [detectedMeta, setDetectedMeta] = useState<ScannedMeta>({});
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedPhoto[]>([]);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const [scannedPaper, setScannedPaper] = useState("");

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

  async function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setError("");
    setScannedPaper("");
    setDetectedMeta({});

    try {
      const newPhotos: SelectedPhoto[] = await Promise.all(
        files.map(async (file, idx) => {
          const base64 = await readFileAsBase64(file);
          return {
            id: `${Date.now()}-${idx}-${file.name}`,
            name: file.name,
            mimeType: file.type || "image/jpeg",
            base64,
            previewUrl: URL.createObjectURL(file),
          };
        })
      );

      setSelectedPhotos((prev) => [...prev, ...newPhotos]);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to read selected images."
      );
    } finally {
      e.target.value = "";
    }
  }

  function removePhoto(id: string) {
    setSelectedPhotos((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  }

  function clearAllPhotos() {
    setSelectedPhotos((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return [];
    });
    setScannedPaper("");
    setDetectedMeta({});
    setError("");
  }

  async function handleScanSubmit() {
    if (selectedPhotos.length === 0) {
      setError("Please select at least one question paper photo first.");
      return;
    }

    setScanning(true);
    setError("");
    setScannedPaper("");
    setDetectedMeta({});

    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images: selectedPhotos.map((photo) => ({
            imageBase64: photo.base64,
            mimeType: photo.mimeType,
          })),
          schoolName,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Failed to scan image(s).");
      } else {
        setScannedPaper(data.paper || "");
        if (data.meta && typeof data.meta === "object") {
          setDetectedMeta(data.meta);
        }
      }
    } catch {
      setError("Network error while scanning image(s). Please try again.");
    } finally {
      setScanning(false);
    }
  }

  const finalSchoolName =
    schoolName.trim() || detectedMeta.schoolName || "Examination Paper";
  const finalAddress = detectedMeta.address || "";
  const finalExam = exam.trim() || detectedMeta.exam || "";
  const finalSubject = subject.trim() || detectedMeta.subject || "";
  const finalClass = className.trim() || detectedMeta.className || "";
  const finalMarks = marks.trim() || detectedMeta.marks || "";
  const finalDuration = duration.trim() || detectedMeta.duration || "";

  const isColorfulHeader = Boolean(
    headerImage ||
      /bagahar/i.test(finalSchoolName) ||
      /bagahar/i.test(finalAddress)
  );

  const cleanedInstructions = (detectedMeta.instructions || []).filter(
    (item) =>
      !/paper_body_(start|end)/i.test(item) && !/^\[\[.*\]\]$/.test(item)
  );

  const hasAnyMetaValue = Boolean(
    finalExam || finalClass || finalSubject || finalDuration || finalMarks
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
              02
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight">
                Scan Paper to PDF
              </span>
              <p className="mt-0.5 text-xs text-blue-100 sm:text-sm">
                Upload single or multiple page photos and convert into one A4
                print-ready PDF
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
        <div className="no-print space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              School Header &amp; Exam Settings
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Upload your school header image to keep its exact design, and set
              Class, Subject, Time, MM, or Exam to update those fields.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-800">
                  Exact School Header Banner (Optional)
                </p>
                <p className="text-xs text-slate-500">
                  Upload your school header image so it spans full width with
                  matching paper body styling.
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
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700">
                School Name (Optional)
              </label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Leave blank if using header image or scanned school name"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Class
              </label>
              <input
                type="text"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="e.g. Class 4 or 4th"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Computer or General Knowledge"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700">
                Exam / Marks / Duration
              </label>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={exam}
                  onChange={(e) => setExam(e.target.value)}
                  placeholder="Exam (e.g. FA-III August 2026)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={marks}
                  onChange={(e) => setMarks(e.target.value)}
                  placeholder="MM (e.g. 25)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="Time (e.g. 1 Hour)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 p-6 text-center">
            <p className="text-base font-bold text-indigo-950">
              Upload Question Paper Photos (Single or Multiple Pages)
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Select one or multiple page photos in order. AI will extract all
              questions and format them cleanly for A4 printing.
            </p>
            <label className="mt-4 inline-block cursor-pointer rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800">
              + Choose Page Photo(s)
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilesChange}
                disabled={scanning}
                className="hidden"
              />
            </label>
          </div>

          {selectedPhotos.length > 0 && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-800">
                  Selected Pages ({selectedPhotos.length})
                </p>
                <button
                  type="button"
                  onClick={clearAllPhotos}
                  disabled={scanning}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                >
                  Clear All
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {selectedPhotos.map((photo, index) => (
                  <div
                    key={photo.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={photo.previewUrl}
                        alt={`Page ${index + 1}`}
                        className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-blue-900">
                          Page {index + 1}
                        </p>
                        <p className="truncate text-xs text-slate-600">
                          {photo.name}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removePhoto(photo.id)}
                      disabled={scanning}
                      className="rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleScanSubmit}
                disabled={scanning}
                className="w-full rounded-xl bg-blue-700 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
              >
                {scanning
                  ? `Scanning ${selectedPhotos.length} Page(s)...`
                  : `Scan ${selectedPhotos.length} Page(s) & Convert to Paper`}
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
              {error}
            </div>
          )}
        </div>

        {scannedPaper && (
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

            {/* Live editable bar for Class, Subject, Time, MM, Exam without touching the rest of the header */}
            <div className="no-print mb-4 grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Exam
                </label>
                <input
                  type="text"
                  value={exam}
                  onChange={(e) => setExam(e.target.value)}
                  placeholder={detectedMeta.exam || "FA-III August 2026"}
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
                  placeholder={detectedMeta.className || "Class 4"}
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
                  placeholder={detectedMeta.subject || "Subject"}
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
                  placeholder={detectedMeta.duration || "Time"}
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
                  placeholder={detectedMeta.marks || "MM"}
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

                  {/* Aligned overlays only over Class, Subject, Time, MM, and Exam when overridden */}
                  {(exam.trim() ||
                    className.trim() ||
                    subject.trim() ||
                    duration.trim() ||
                    marks.trim()) && (
                    <>
                      {exam.trim() && (
                        <span className="pointer-events-none absolute right-[5.5%] top-[23.5%] rounded bg-white/95 px-2 py-0.5 text-xs font-extrabold text-rose-900 shadow-2xs sm:text-sm">
                          {exam.trim()}
                        </span>
                      )}
                      {className.trim() && (
                        <span className="pointer-events-none absolute left-[6.5%] top-[37.5%] bg-white/95 px-1.5 py-0.5 text-xs font-bold text-blue-950 sm:text-sm">
                          {className.trim()}
                        </span>
                      )}
                      {subject.trim() && (
                        <span className="pointer-events-none absolute right-[6.5%] top-[37.5%] bg-white/95 px-1.5 py-0.5 text-xs font-bold text-blue-950 sm:text-sm">
                          Subject: {subject.trim()}
                        </span>
                      )}
                      {duration.trim() && (
                        <span className="pointer-events-none absolute left-[6.5%] top-[45.5%] bg-white/95 px-1.5 py-0.5 text-xs font-bold text-blue-950 sm:text-sm">
                          Time- {duration.trim()}
                        </span>
                      )}
                      {marks.trim() && (
                        <span className="pointer-events-none absolute right-[6.5%] top-[45.5%] bg-white/95 px-1.5 py-0.5 text-xs font-bold text-blue-950 sm:text-sm">
                          MM:{marks.trim()}
                        </span>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <div className="w-full text-center">
                  <h2 className="text-xl font-extrabold uppercase tracking-wide text-slate-950">
                    {finalSchoolName}
                  </h2>
                  {finalAddress && (
                    <p className="mt-0.5 text-xs font-medium text-slate-600">
                      {finalAddress}
                    </p>
                  )}
                  {hasAnyMetaValue && (
                    <>
                      <p className="mt-1 text-sm font-bold text-slate-800">
                        {[
                          finalExam,
                          finalSubject ? `Subject: ${finalSubject}` : "",
                          finalClass ? `Class: ${finalClass}` : "",
                        ]
                          .filter(Boolean)
                          .join(" | ")}
                      </p>
                      {(finalDuration || finalMarks) && (
                        <div className="mt-2 flex flex-wrap items-center justify-between border-t border-slate-200 pt-2 text-xs font-bold text-slate-800 sm:text-sm">
                          <span>
                            {finalDuration ? `Time: ${finalDuration}` : ""}
                          </span>
                          <span>{finalMarks ? `MM: ${finalMarks}` : ""}</span>
                        </div>
                      )}
                    </>
                  )}
                  {cleanedInstructions.length > 0 && (
                    <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-left text-xs text-slate-800">
                      <p className="font-bold">General Instructions:</p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4">
                        {cleanedInstructions.map((inst, i) => (
                          <li key={i}>{inst}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div
                className={`mt-4 w-full pt-3 ${
                  isColorfulHeader
                    ? "border-t-2 border-lime-600"
                    : "border-t border-slate-300"
                }`}
              >
                {renderFormattedPaper(scannedPaper, isColorfulHeader)}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}