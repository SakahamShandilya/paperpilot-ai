"use client";

import React, { useState } from "react";
import Link from "next/link";

interface ScannedQuestion {
  id: string;
  number: string;
  text: string;
  marks: string;
}

interface ScannedSection {
  id: string;
  title: string;
  questions: ScannedQuestion[];
}

export default function CreateScanPaperPage() {
  const [schoolName, setSchoolName] = useState("EXAMINATION PAPER");
  const [examName, setExamName] = useState("Annual / Term Exam");
  const [className, setClassName] = useState("Class 5");
  const [subject, setSubject] = useState("General Knowledge");
  const [timeAllowed, setTimeAllowed] = useState("1 Hour");
  const [maxMarks, setMaxMarks] = useState("25");

  const [files, setFiles] = useState<File[]>([]);
  const [fontSize, setFontSize] = useState<number>(15);
  const [instructions, setInstructions] = useState(
    "Read all questions carefully and answer clearly."
  );
  const [sections, setSections] = useState<ScannedSection[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const picked = Array.from(e.target.files);
    setFiles((prev) => [...prev, ...picked]);
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleScan = async () => {
    setErrorMsg("");
    if (files.length === 0) {
      setErrorMsg("Please select at least one question paper photo.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("schoolName", schoolName);
      formData.append("examName", examName);
      formData.append("className", className);
      formData.append("subject", subject);
      formData.append("timeAllowed", timeAllowed);
      formData.append("maxMarks", maxMarks);
      files.forEach((f) => formData.append("images", f));

      const res = await fetch("/api/paper", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Scan failed.");
      }

      if (typeof data.instructions === "string" && data.instructions.trim()) {
        setInstructions(data.instructions.trim());
      }

      const rawSections = Array.isArray(data.sections) ? data.sections : [];
      const formatted: ScannedSection[] = rawSections.map(
        (sec: { title?: string; questions?: Array<{ number?: string; text?: string; marks?: string }> }, sIdx: number) => ({
          id: `scan-sec-${Date.now()}-${sIdx}`,
          title: sec.title || `Section ${String.fromCharCode(65 + sIdx)}`,
          questions: Array.isArray(sec.questions)
            ? sec.questions.map((q, qIdx) => ({
                id: `scan-q-${Date.now()}-${sIdx}-${qIdx}`,
                number: q.number || String(qIdx + 1),
                text: q.text || "",
                marks: q.marks !== undefined ? String(q.marks) : "2",
              }))
            : [],
        })
      );

      setSections(formatted);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to scan paper.");
    } finally {
      setLoading(false);
    }
  };

  const updateSectionTitle = (secId: string, newTitle: string) => {
    setSections((prev) =>
      prev.map((s) => (s.id === secId ? { ...s, title: newTitle } : s))
    );
  };

  const updateQuestionText = (secId: string, qId: string, newText: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === secId
          ? {
              ...s,
              questions: s.questions.map((q) =>
                q.id === qId ? { ...q, text: newText } : q
              ),
            }
          : s
      )
    );
  };

  const updateQuestionMarks = (secId: string, qId: string, newMarks: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === secId
          ? {
              ...s,
              questions: s.questions.map((q) =>
                q.id === qId ? { ...q, marks: newMarks } : q
              ),
            }
          : s
      )
    );
  };

  const deleteQuestion = (secId: string, qId: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === secId
          ? { ...s, questions: s.questions.filter((q) => q.id !== qId) }
          : s
      )
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Top Toolbar */}
      <div className="print:hidden sticky top-0 z-10 border-b bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/" className="font-semibold text-blue-600 hover:underline">
            PaperPilot AI
          </Link>
          <span className="text-slate-300">|</span>
          <span className="text-sm font-medium">Paper Scanner & Formatter</span>
        </div>

        {/* Font Size & Print Controls */}
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-600 font-medium">Font Size:</span>
          <button
            type="button"
            onClick={() => setFontSize((prev) => Math.max(12, prev - 1))}
            className="rounded border bg-slate-50 px-2.5 py-1 font-semibold hover:bg-slate-100"
          >
            -
          </button>
          <span className="min-w-[44px] text-center font-semibold">{fontSize}px</span>
          <button
            type="button"
            onClick={() => setFontSize((prev) => Math.min(22, prev + 1))}
            className="rounded border bg-slate-50 px-2.5 py-1 font-semibold hover:bg-slate-100"
          >
            +
          </button>
          <select
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="rounded border bg-white px-2 py-1"
          >
            <option value={14}>14px</option>
            <option value={15}>15px</option>
            <option value={16}>16px</option>
            <option value={17}>17px</option>
            <option value={18}>18px</option>
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            className="ml-2 rounded bg-blue-600 px-4 py-1.5 font-medium text-white hover:bg-blue-700"
          >
            Print / Save Clean PDF
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-6xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Upload & Header Controls */}
        <div className="print:hidden lg:col-span-4 space-y-3 bg-white p-4 rounded-lg border shadow-sm h-fit text-sm">
          <h2 className="text-base font-semibold">Header & Scan Photos</h2>

          <div>
            <label className="block text-slate-600 mb-1">Header Title</label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full rounded border px-3 py-1.5"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-600 mb-1">Exam</label>
              <input
                type="text"
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                className="w-full rounded border px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Class</label>
              <input
                type="text"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full rounded border px-3 py-1.5"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-slate-600 mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded border px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Time</label>
              <input
                type="text"
                value={timeAllowed}
                onChange={(e) => setTimeAllowed(e.target.value)}
                className="w-full rounded border px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">MM</label>
              <input
                type="text"
                value={maxMarks}
                onChange={(e) => setMaxMarks(e.target.value)}
                className="w-full rounded border px-3 py-1.5"
              />
            </div>
          </div>

          <div className="border-2 border-dashed rounded-lg p-3 text-center space-y-2">
            <p className="text-xs text-slate-600">
              Upload one or more question paper page photos
            </p>
            <label className="inline-block cursor-pointer rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700">
              + Choose Page Photo(s)
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {files.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                <span>Selected Pages ({files.length})</span>
                <button
                  type="button"
                  onClick={() => setFiles([])}
                  className="text-red-600 hover:underline"
                >
                  Clear All
                </button>
              </div>
              {files.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between rounded border bg-slate-50 px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate">
                    Page {idx + 1}: {file.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="text-red-600 hover:underline ml-2 shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleScan}
            className="w-full rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading
              ? "Scanning..."
              : `Scan ${files.length || ""} Page(s) & Convert to Paper`}
          </button>

          {errorMsg && (
            <div className="rounded border border-red-300 bg-red-50 p-2.5 text-xs text-red-700 break-words">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Right Editable A4 Sheet */}
        <div className="lg:col-span-8">
          <div
            style={{ fontSize: `${fontSize}px` }}
            className="bg-white border shadow-sm p-8 min-h-[842px] leading-relaxed print:border-0 print:shadow-none print:p-0"
          >
            {/* Header */}
            <div className="w-full border-b-2 border-slate-900 pb-3 mb-3 text-center">
              <div
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => setSchoolName(e.currentTarget.textContent || "")}
                className="text-[1.25em] font-bold uppercase tracking-wide outline-none rounded focus:ring-1 focus:ring-blue-400"
              >
                {schoolName}
              </div>
              <div className="mt-1 font-medium text-slate-700">
                {examName} • {className} • {subject}
              </div>
            </div>

            {/* Meta Bar */}
            <div className="flex items-center justify-between font-medium border-b pb-2 mb-3">
              <span>Time: {timeAllowed}</span>
              <span>Max. Marks: {maxMarks}</span>
            </div>

            {/* Editable Instructions */}
            <div
              contentEditable
              suppressContentEditableWarning
              onBlur={(e) => setInstructions(e.currentTarget.textContent || "")}
              className="mb-5 italic text-slate-700 outline-none rounded px-1 focus:ring-1 focus:ring-blue-400"
            >
              {instructions}
            </div>

            {/* Sections & Editable Questions */}
            {sections.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-[0.9em] print:hidden">
                Upload photos on the left and click Scan to extract editable questions.
              </div>
            ) : (
              <div className="space-y-6">
                {sections.map((sec) => (
                  <div key={sec.id} className="space-y-3">
                    <div
                      contentEditable
                      suppressContentEditableWarning
                      onBlur={(e) =>
                        updateSectionTitle(sec.id, e.currentTarget.textContent || "")
                      }
                      className="font-bold uppercase border-b border-slate-300 pb-1 outline-none rounded px-1 focus:ring-1 focus:ring-blue-400"
                    >
                      {sec.title}
                    </div>

                    <div className="space-y-2.5">
                      {sec.questions.map((q, idx) => (
                        <div
                          key={q.id}
                          className="flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-2 flex-1">
                            <span className="font-semibold shrink-0">
                              {q.number || `${idx + 1}.`}
                            </span>
                            <div
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) =>
                                updateQuestionText(
                                  sec.id,
                                  q.id,
                                  e.currentTarget.textContent || ""
                                )
                              }
                              className="flex-1 outline-none rounded px-1 focus:ring-1 focus:ring-blue-400"
                            >
                              {q.text}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 font-medium">
                            <span>[</span>
                            <span
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) =>
                                updateQuestionMarks(
                                  sec.id,
                                  q.id,
                                  (e.currentTarget.textContent || "1").trim()
                                )
                              }
                              className="outline-none rounded px-1 focus:ring-1 focus:ring-blue-400"
                            >
                              {q.marks}
                            </span>
                            <span>]</span>
                            <button
                              type="button"
                              onClick={() => deleteQuestion(sec.id, q.id)}
                              className="print:hidden text-xs text-red-600 hover:underline ml-1"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}