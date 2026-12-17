"use client";

import React, { useState } from "react";
import Link from "next/link";

interface QuestionItem {
  id: string;
  section: string;
  text: string;
  marks: number;
}

export default function ManualPaperPage() {
  const [schoolName, setSchoolName] = useState("SCHOOL EXAMINATION PAPER");
  const [examName, setExamName] = useState("Periodic Test");
  const [className, setClassName] = useState("Class 8");
  const [subject, setSubject] = useState("Science");
  const [timeAllowed, setTimeAllowed] = useState("1.5 Hours");
  const [maxMarks, setMaxMarks] = useState("40");

  const [sectionInput, setSectionInput] = useState("Section A - Short Answer");
  const [questionInput, setQuestionInput] = useState("");
  const [marksInput, setMarksInput] = useState("2");

  const [questions, setQuestions] = useState<QuestionItem[]>([
    {
      id: "1",
      section: "Section A - Short Answer",
      text: "Define photosynthesis and write its word equation.",
      marks: 3,
    },
  ]);

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim()) return;

    const parsedMarks = Math.max(1, Number(marksInput) || 1);
    const newItem: QuestionItem = {
      id: String(Date.now()),
      section: sectionInput.trim() || "Section A",
      text: questionInput.trim(),
      marks: parsedMarks,
    };

    setQuestions((prev) => [...prev, newItem]);
    setQuestionInput("");
  };

  const handleDeleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const groupedSections = questions.reduce<Record<string, QuestionItem[]>>(
    (acc, item) => {
      if (!acc[item.section]) acc[item.section] = [];
      acc[item.section].push(item);
      return acc;
    },
    {}
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="print:hidden border-b bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Link href="/" className="font-semibold text-blue-600 hover:underline">
            PaperPilot AI
          </Link>
          <span className="text-slate-300">|</span>
          <span className="text-sm font-medium">Manual Paper Builder</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Print / Save Clean PDF
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-6xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="print:hidden lg:col-span-5 space-y-4 bg-white p-4 rounded-lg border shadow-sm h-fit">
          <h2 className="text-base font-semibold">1. Paper & Header Details</h2>

          <div className="space-y-3 text-sm">
            <div>
              <label className="block text-slate-600 mb-1">Header Title</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full rounded border px-3 py-2"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">Exam</label>
                <input
                  type="text"
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                  className="w-full rounded border px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Class</label>
                <input
                  type="text"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full rounded border px-3 py-2"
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
                  className="w-full rounded border px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Time</label>
                <input
                  type="text"
                  value={timeAllowed}
                  onChange={(e) => setTimeAllowed(e.target.value)}
                  className="w-full rounded border px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">MM</label>
                <input
                  type="text"
                  value={maxMarks}
                  onChange={(e) => setMaxMarks(e.target.value)}
                  className="w-full rounded border px-3 py-2"
                />
              </div>
            </div>
          </div>

          <hr />

          <form onSubmit={handleAddQuestion} className="space-y-3 text-sm">
            <h2 className="text-base font-semibold">2. Add Question</h2>

            <div>
              <label className="block text-slate-600 mb-1">Section</label>
              <input
                type="text"
                value={sectionInput}
                onChange={(e) => setSectionInput(e.target.value)}
                placeholder="e.g. Section A - MCQs"
                className="w-full rounded border px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-slate-600 mb-1">Question Text</label>
              <textarea
                rows={3}
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder="Type your question here..."
                className="w-full rounded border px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-slate-600 mb-1">Marks</label>
              <input
                type="number"
                min={1}
                value={marksInput}
                onChange={(e) => setMarksInput(e.target.value)}
                className="w-full rounded border px-3 py-2"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800"
            >
              + Add Question to Sheet
            </button>
          </form>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white border shadow-sm p-8 min-h-[842px] print:shadow-none print:border-0 print:p-0">
            <div className="w-full border-b-2 border-slate-900 pb-3 mb-4 text-center">
              <h1 className="text-xl font-bold uppercase tracking-wide">
                {schoolName || "EXAMINATION PAPER"}
              </h1>
              <p className="text-sm font-medium text-slate-700 mt-1">
                {examName} • {className} • {subject}
              </p>
            </div>

            <div className="flex items-center justify-between text-sm font-medium border-b pb-2 mb-6">
              <span>Time: {timeAllowed}</span>
              <span>Max. Marks: {maxMarks}</span>
            </div>

            <div className="space-y-6">
              {Object.entries(groupedSections).map(([secTitle, secQuestions]) => (
                <div key={secTitle} className="space-y-3">
                  <h3 className="text-sm font-bold uppercase border-b border-slate-300 pb-1">
                    {secTitle}
                  </h3>
                  <ol className="space-y-2.5 text-sm">
                    {secQuestions.map((q, idx) => (
                      <li key={q.id} className="flex items-start justify-between gap-4">
                        <div className="flex gap-2">
                          <span className="font-semibold">{idx + 1}.</span>
                          <span>{q.text}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-medium text-slate-700">[{q.marks}]</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="print:hidden text-xs text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}