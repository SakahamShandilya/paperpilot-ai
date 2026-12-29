"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

type QuestionType = "mcq" | "case_study" | "short" | "long";
type PaperFormatOption = "mixed" | "mcq" | "case_study" | "short" | "long";

type GeneratedQuestion = {
  id: number;
  type: QuestionType;
  marks: number;
  question: string;
  options?: string[];
  answer: string;
  steps?: string[];
  pyqTag?: string;
};

function normalizeAnswer(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/^[a-d]\)\s*/i, "")
    .replace(/\s+/g, " ");
}

function FormattedMathText({ text }: { text: string }) {
  const cleaned = text.replace(/\*\*/g, "");
  const parts = cleaned.split(/(\^[a-zA-Z0-9()+-]+)/g);

  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("^")) {
          const exp = part.slice(1).replace(/^\((.*)\)$/, "$1");
          return (
            <sup key={idx} className="text-[0.72em] leading-none align-super">
              {exp}
            </sup>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}

export default function TestYourselfPage() {
  const [studentName, setStudentName] = useState("");
  const [board, setBoard] = useState("CBSE");
  const [standard, setStandard] = useState("Class 10");
  const [subject, setSubject] = useState("Mathematics");
  const [syllabus, setSyllabus] = useState("");
  const [paperFormat, setPaperFormat] = useState<PaperFormatOption>("mixed");
  const [questionCount, setQuestionCount] = useState(30);
  const [strictMode, setStrictMode] = useState(true);
  const [pyqStyle, setPyqStyle] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    try {
      const savedName = window.localStorage.getItem("paperpilot_student_name");
      const savedKey = window.localStorage.getItem("paperpilot_teacher_key");
      if (savedName && savedName.trim()) {
        setStudentName(savedName.trim());
      } else if (savedKey && savedKey.trim()) {
        setStudentName(savedKey.replace(/^phone:/i, "Student "));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleNameChange = (value: string) => {
    setStudentName(value);
    try {
      window.localStorage.setItem("paperpilot_student_name", value);
    } catch {
      // ignore
    }
  };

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
          studentName: studentName.trim() || "Student",
          board,
          standard,
          subject,
          syllabus: syllabus.trim(),
          paperFormat,
          questionCount: Math.max(30, Number(questionCount) || 30),
          strictSyllabusOnly: strictMode,
          pyqInspired: pyqStyle,
        }),
      });

      const rawText = await res.text();
      let data: { error?: string; questions?: GeneratedQuestion[] } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error("Server timeout ya network error aaya (30 questions mein zyada time lag gaya). Please dobara try karein.");
      }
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
    const picked = normalizeAnswer(userAnswers[q.id] || "");
    const expected = normalizeAnswer(q.answer || "");
    return picked && expected && picked === expected ? acc + q.marks : acc;
  }, 0);

  const formatOptions: Array<{
    value: PaperFormatOption;
    title: string;
    desc: string;
    recommended?: boolean;
  }> = [
    {
      value: "mixed",
      title: "Mixed (Mock Test Question Paper)",
      desc: "MCQs, Case Studies, Short & Long answers balanced.",
      recommended: true,
    },
    {
      value: "mcq",
      title: "MCQ Only",
      desc: "Objective 1-mark questions with 4 options.",
    },
    {
      value: "case_study",
      title: "Case Study",
      desc: "Passage/scenario-based competency questions.",
    },
    {
      value: "short",
      title: "Short Answer",
      desc: "2–3 mark conceptual questions with steps.",
    },
    {
      value: "long",
      title: "Long Answer",
      desc: "5-mark derivations & detailed step-by-step solutions.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 print:bg-white">
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            background: #ffffff !important;
          }
          .print-paper {
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
          }
        }
      `}</style>

      <header className="no-print bg-slate-900 text-white px-6 py-4">
        <div className="mx-auto max-w-5xl flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold">Test Yourself</h1>
            <p className="text-xs text-slate-300">
              Strict Syllabus Mock Test • PYQ-Style Practice • Step Solutions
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

      <main className="mx-auto max-w-5xl px-4 py-8 space-y-8 print:py-0 print:px-0">
        <form
          onSubmit={handleGenerate}
          className="no-print bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Student Name (Paper par print hoga)
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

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
              rows={4}
              value={syllabus}
              onChange={(e) => setSyllabus(e.target.value)}
              placeholder="Example: Algebra (Quadratic Equations, Arithmetic Progressions), Statistics (Mean, Median, Mode)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Paper Type Choose Karein:
              </span>
              <span className="inline-flex items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                RECOMMENDED • Mock Test Question Paper
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {formatOptions.map((opt) => {
                const active = paperFormat === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPaperFormat(opt.value)}
                    className={`text-left rounded-xl border p-3.5 transition ${
                      active
                        ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {opt.title}
                      </span>
                      {opt.recommended && (
                        <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          RECOMMENDED
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={strictMode}
                  onChange={(e) => setStrictMode(e.target.checked)}
                />
                Strict Syllabus Lock
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={pyqStyle}
                  onChange={(e) => setPyqStyle(e.target.checked)}
                />
                PYQ-Style Mock Pattern
              </label>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium"
              >
                <option value={30}>30 Questions (Min)</option>
                <option value={40}>40 Questions</option>
                <option value={50}>50 Questions</option>
              </select>

              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                {loading ? "Generating Paper..." : "Generate Test Paper"}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-300 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}
        </form>

        {questions.length > 0 && (
          <div className="print-paper bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[11px] font-bold">
                    Mock Test Question Paper
                  </span>
                  <span className="text-xs text-slate-500">
                    {questions.length} Questions
                  </span>
                </div>
                <h2 className="text-lg font-bold">
                  {board} • {standard} • {subject}
                </h2>
                <p className="text-sm font-medium text-slate-700">
                  Student Name:{" "}
                  <span className="underline decoration-slate-400">
                    {studentName.trim() || "________________"}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500">
                  Note: Questions are AI-generated in PYQ/competency mock style based
                  strictly on your entered syllabus.
                </p>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="no-print rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-medium hover:bg-slate-50"
              >
                Print Paper
              </button>
            </div>

            {questions.map((q, idx) => {
              const picked = userAnswers[q.id] || "";
              const isMcqCorrect =
                q.type === "mcq" &&
                picked.trim().length > 0 &&
                normalizeAnswer(picked) === normalizeAnswer(q.answer || "");

              return (
                <div
                  key={q.id}
                  className="space-y-3 border-b border-slate-100 pb-5 break-inside-avoid"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-100 text-slate-700 px-2 py-0.5 text-[11px] font-semibold uppercase">
                      {q.type.replace("_", " ")}
                    </span>
                    {q.pyqTag && (
                      <span className="rounded bg-blue-50 text-blue-700 px-2 py-0.5 text-[11px] font-medium">
                        {q.pyqTag}
                      </span>
                    )}
                    <span className="text-xs text-slate-500">({q.marks} Marks)</span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 whitespace-pre-line">
                    Q{idx + 1}. <FormattedMathText text={q.question} />
                  </p>

                  {q.type === "mcq" && q.options && q.options.length > 0 ? (
                    <div className="space-y-1.5 pl-3">
                      {q.options.map((opt) => (
                        <label
                          key={opt}
                          className="flex items-center gap-2 text-sm cursor-pointer"
                        >
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            value={opt}
                            checked={picked === opt}
                            onChange={() =>
                              setUserAnswers((prev) => ({ ...prev, [q.id]: opt }))
                            }
                          />
                          <span>
                            <FormattedMathText text={opt} />
                          </span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <textarea
                      rows={q.type === "long" ? 5 : 3}
                      value={picked}
                      onChange={(e) =>
                        setUserAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder="Apna step-by-step answer yahan likhein..."
                      className="no-print w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  )}

                  {submitted && (
                    <>
                      {q.type === "mcq" ? (
                        <div
                          className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                            isMcqCorrect
                              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                              : "bg-red-50 border-red-300 text-red-900"
                          }`}
                        >
                          <p className="font-bold">
                            {isMcqCorrect ? "Correct Answer" : "Wrong Answer"}
                          </p>
                          <p className="mt-0.5">
                            Your Choice:{" "}
                            <FormattedMathText text={picked || "Not attempted"} /> |
                            Model Answer:{" "}
                            <FormattedMathText text={q.answer} />
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-lg bg-slate-50 border border-slate-300 px-4 py-3 text-xs text-slate-900 space-y-1.5">
                          <p className="font-bold text-slate-800">
                            Step-by-Step Solution:
                          </p>
                          {q.steps && q.steps.length > 0 ? (
                            <ol className="list-decimal pl-5 space-y-1">
                              {q.steps.map((step, sIdx) => (
                                <li key={sIdx}>
                                  <FormattedMathText text={step} />
                                </li>
                              ))}
                            </ol>
                          ) : null}
                          <p className="pt-1 font-semibold text-slate-900">
                            Final Answer: <FormattedMathText text={q.answer} />
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}

            <div className="no-print flex flex-wrap items-center justify-between gap-4">
              {submitted ? (
                <p className="text-sm font-bold text-slate-900">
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
                Submit Test &amp; View Solutions
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}