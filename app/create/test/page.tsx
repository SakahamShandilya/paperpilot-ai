"use client";

import React, { useState } from "react";
import Link from "next/link";

type GeneratedQuestion = {
  id: number;
  type: "mcq" | "short" | "long";
  marks: number;
  question: string;
  options?: string[];
  answer: string;
};

export default function TestYourselfPage() {
  const [board, setBoard] = useState("CBSE");
  const [standard, setStandard] = useState("Class 10");
  const [subject, setSubject] = useState("Science");
  const [syllabus, setSyllabus] = useState("");
  const [questionCount, setQuestionCount] = useState(5);
  const [strictMode, setStrictMode] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitted(false);
    setUserAnswers({});

    if (!syllabus.trim()) {
      setErrorMsg("Please apna syllabus ya chapters paste karein.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/student-test/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          board,
          standard,
          subject,
          syllabus: syllabus.trim(),
          questionCount,
          strictSyllabusOnly: strictMode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Paper generate nahi ho paya.");
      }

      setQuestions(Array.isArray(data.questions) ? data.questions : []);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Kuch galat hua, dobara try karein."
      );
    } finally {
      setLoading(false);
    }
  };

  const mcqList = questions.filter((q) => q.type === "mcq");
  const mcqScore = mcqList.reduce((acc, q) => {
    const picked = (userAnswers[q.id] || "").trim().toLowerCase();
    const expected = q.answer.trim().toLowerCase();
    return picked && expected && picked === expected ? acc + q.marks : acc;
  }, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-slate-900 text-white px-6 py-4">
        <div className="mx-auto max-w-4xl flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">Test Yourself</h1>
            <p className="text-xs text-slate-300">
              Strict Syllabus Generator & Student Self-Test
            </p>
          </div>
          <Link
            href="/create"
            className="rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-medium"
          >
            &lt;- Back to 2 Modes
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 space-y-8">
        <form
          onSubmit={handleGenerate}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Board
              </label>
              <select
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="State Board">State Board</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Standard / Class
              </label>
              <input
                type="text"
                value={standard}
                onChange={(e) => setStandard(e.target.value)}
                placeholder="Class 10"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Mathematics / Science"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Syllabus / Topics (Sirf yahin se questions banenge)
            </label>
            <textarea
              rows={5}
              value={syllabus}
              onChange={(e) => setSyllabus(e.target.value)}
              placeholder="Example: Chemical Reactions and Equations, Acids Bases and Salts (only neutralization & pH scale)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={strictMode}
                onChange={(e) => setStrictMode(e.target.checked)}
              />
              Strict Syllabus Lock (out-of-syllabus topics forbidden)
            </label>

            <div className="flex items-center gap-3">
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium"
              >
                <option value={5}>5 Questions</option>
                <option value={8}>8 Questions</option>
                <option value={10}>10 Questions</option>
              </select>

              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                {loading ? "Generating..." : "Generate Test Paper"}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}
        </form>

        {questions.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold">
                  {board} • {standard} • {subject}
                </h2>
                <p className="text-xs text-slate-500">
                  Attempt below and click Submit Test to check MCQ score &amp; answers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
              >
                Print Paper
              </button>
            </div>

            {questions.map((q, idx) => (
              <div key={q.id} className="space-y-2 border-b border-slate-100 pb-4">
                <p className="text-sm font-semibold text-slate-900">
                  Q{idx + 1}. {q.question}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    ({q.marks} Marks)
                  </span>
                </p>

                {q.type === "mcq" && q.options ? (
                  <div className="space-y-1.5 pl-3">
                    {q.options.map((opt) => (
                      <label key={opt} className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          value={opt}
                          checked={userAnswers[q.id] === opt}
                          onChange={() =>
                            setUserAnswers((prev) => ({ ...prev, [q.id]: opt }))
                          }
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <textarea
                    rows={q.type === "long" ? 4 : 2}
                    value={userAnswers[q.id] || ""}
                    onChange={(e) =>
                      setUserAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder="Apna answer yahan likhein..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                )}

                {submitted && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900">
                    <strong>Model Answer:</strong> {q.answer}
                  </div>
                )}
              </div>
            ))}

            <div className="flex items-center justify-between">
              {submitted ? (
                <p className="text-sm font-bold text-emerald-700">
                  MCQ Score: {mcqScore} marks
                </p>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setSubmitted(true)}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-semibold"
              >
                Submit Test &amp; View Answers
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
