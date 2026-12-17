"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

type SectionType = "mcq" | "tick" | "match" | "general";

interface QuestionItem {
  id: string;
  number: string;
  text: string;
  options: string[];
  marks: string;
}

interface SectionBlock {
  id: string;
  title: string;
  type: SectionType;
  sectionMarks: string;
  questions: QuestionItem[];
  matchLeft: string[];
  matchRight: string[];
}

interface QuotaInfo {
  allowed: boolean;
  planType: "free" | "monthly" | "yearly";
  dailyCount: number;
  remaining: number;
  limit: number;
}

function getOrCreateTeacherKey(): string {
  if (typeof window === "undefined") return "server-default";
  const storageKey = "paperpilot_teacher_key";
  let existing = window.localStorage.getItem(storageKey);
  if (!existing) {
    const randomPart =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    existing = `teacher_${randomPart}`;
    window.localStorage.setItem(storageKey, existing);
  }
  return existing;
}

function extractDominantColorFromDataUrl(
  dataUrl: string,
  callback: (hex: string) => void
) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 64;
    canvas.height = 64;
    ctx.drawImage(img, 0, 0, 64, 64);

    const data = ctx.getImageData(0, 0, 64, 64).data;
    const buckets: Record<
      string,
      { score: number; r: number; g: number; b: number }
    > = {};

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      if (a < 128) continue;

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max - min;

      if (max > 235 && sat < 30) continue;
      if (max < 40) continue;

      const weight = 1 + sat / 28;

      const qR = Math.round(r / 32) * 32;
      const qG = Math.round(g / 32) * 32;
      const qB = Math.round(b / 32) * 32;
      const key = `${qR},${qG},${qB}`;

      if (!buckets[key]) {
        buckets[key] = { score: 0, r: 0, g: 0, b: 0 };
      }
      buckets[key].score += weight;
      buckets[key].r += r * weight;
      buckets[key].g += g * weight;
      buckets[key].b += b * weight;
    }

    let best: { score: number; r: number; g: number; b: number } | null = null;
    for (const key of Object.keys(buckets)) {
      if (!best || buckets[key].score > best.score) {
        best = buckets[key];
      }
    }

    if (best && best.score > 0) {
      const avgR = Math.min(125, Math.round(best.r / best.score));
      const avgG = Math.min(135, Math.round(best.g / best.score));
      const avgB = Math.min(125, Math.round(best.b / best.score));
      const toHex = (n: number) => n.toString(16).padStart(2, "0");
      callback(`#${toHex(avgR)}${toHex(avgG)}${toHex(avgB)}`);
    }
  };
  img.src = dataUrl;
}

export default function CreateScanPaperPage() {
  const [teacherKey, setTeacherKey] = useState<string>("");
  const [quota, setQuota] = useState<QuotaInfo | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState<boolean>(false);
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "yearly">("monthly");
  const [headerImageUrl, setHeaderImageUrl] = useState<string>("");
  const [themeColor, setThemeColor] = useState<string>("#2e7d32");
  const [matchHeaderStyle, setMatchHeaderStyle] = useState<boolean>(true);
  const [files, setFiles] = useState<File[]>([]);
  const [fontSize, setFontSize] = useState<number>(15);
  const [sections, setSections] = useState<SectionBlock[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [paying, setPaying] = useState<boolean>(false);

  useEffect(() => {
    setTeacherKey(getOrCreateTeacherKey());
  }, []);

  const activeAccent = matchHeaderStyle ? themeColor : "#1e293b";

  const handleHeaderImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setHeaderImageUrl(reader.result);
        extractDominantColorFromDataUrl(reader.result, (detectedHex) => {
          setThemeColor(detectedHex);
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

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
      setErrorMsg("Please select at least one question paper page photo.");
      return;
    }

    const activeTeacherKey = teacherKey || getOrCreateTeacherKey();
    setLoading(true);

    try {
      const formData = new FormData();
      files.forEach((f) => formData.append("images", f));

      const res = await fetch("/api/scan", {
        method: "POST",
        headers: {
          "x-teacher-key": activeTeacherKey,
        },
        body: formData,
      });

      const rawBody = await res.text();
      let data: {
        error?: string | { code?: number; message?: string; status?: string };
        code?: string;
        quota?: QuotaInfo;
        sections?: Array<{
          title?: string;
          type?: string;
          sectionMarks?: string;
          questions?: Array<{
            number?: string;
            text?: string;
            options?: string[];
            marks?: string;
          }>;
          matchLeft?: string[];
          matchRight?: string[];
        }>;
      } = {};

      try {
        data = JSON.parse(rawBody);
      } catch {
        throw new Error(
          `Server returned non-JSON response (HTTP ${res.status}).`
        );
      }

      if (data.quota) {
        setQuota(data.quota);
      }

      if (res.status === 402 || data.code === "QUOTA_EXCEEDED") {
        setShowUpgradeModal(true);
        setErrorMsg(
          typeof data.error === "string"
            ? data.error
            : "Aaj ki 3 free paper limit poori ho chuki hai."
        );
        return;
      }

      if (!res.ok) {
        const errText =
          typeof data.error === "string"
            ? data.error
            : data.error?.message || `Scan failed (HTTP ${res.status}).`;
        throw new Error(errText);
      }

      const rawSections = Array.isArray(data.sections) ? data.sections : [];
      const parsedSections: SectionBlock[] = rawSections.map((sec, sIdx) => {
        const rawType = (sec.type || "").toLowerCase();
        const normalizedType: SectionType =
          rawType === "mcq" || rawType === "tick" || rawType === "match"
            ? rawType
            : "general";

        return {
          id: `sec-${Date.now()}-${sIdx}`,
          title: sec.title || `Q.${sIdx + 1}`,
          type: normalizedType,
          sectionMarks: sec.sectionMarks ? String(sec.sectionMarks) : "",
          questions: Array.isArray(sec.questions)
            ? sec.questions.map((q, qIdx) => ({
                id: `q-${Date.now()}-${sIdx}-${qIdx}`,
                number: q.number || String(qIdx + 1),
                text: q.text || "",
                options: Array.isArray(q.options) ? q.options : [],
                marks: q.marks ? String(q.marks) : "",
              }))
            : [],
          matchLeft: Array.isArray(sec.matchLeft) ? sec.matchLeft : [],
          matchRight: Array.isArray(sec.matchRight) ? sec.matchRight : [],
        };
      });

      setSections(parsedSections);
    } catch (err: unknown) {
      const rawMessage =
        err instanceof Error ? err.message : "Failed to scan paper.";
      if (
        rawMessage.includes("503") ||
        rawMessage.includes("UNAVAILABLE") ||
        rawMessage.includes("high demand")
      ) {
        setErrorMsg(
          "Gemini model is currently experiencing high demand (503). Please wait a few moments and try again."
        );
      } else {
        setErrorMsg(rawMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (
        typeof window !== "undefined" &&
        (window as unknown as { Razorpay?: unknown }).Razorpay
      ) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleUpgradeCheckout = async () => {
    setErrorMsg("");
    setPaying(true);

    try {
      const activeTeacherKey = teacherKey || getOrCreateTeacherKey();
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        throw new Error(
          "Razorpay checkout script load nahi ho paya. Internet check karein."
        );
      }

      const orderRes = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planType: selectedPlan,
          teacherKey: activeTeacherKey,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData?.orderId) {
        throw new Error(orderData?.error || "Payment order create nahi ho paya.");
      }

      const RazorpayConstructor = (
        window as unknown as {
          Razorpay: new (options: Record<string, unknown>) => {
            open: () => void;
          };
        }
      ).Razorpay;

      const rzp = new RazorpayConstructor({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "PaperPilot AI",
        description:
          selectedPlan === "monthly"
            ? "Monthly Unlimited Plan (₹200/month)"
            : "Yearly Unlimited Plan (₹2,000/year)",
        order_id: orderData.orderId,
        theme: { color: "#2563eb" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/payment/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...response,
              teacherKey: activeTeacherKey,
              planType: selectedPlan,
            }),
          });

          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData?.success) {
            setErrorMsg(verifyData?.error || "Payment verify nahi ho paya.");
            setPaying(false);
            return;
          }

          if (verifyData.quota) {
            setQuota(verifyData.quota);
          }
          setShowUpgradeModal(false);
          setErrorMsg("");
          setPaying(false);
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
          },
        },
      });

      rzp.open();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Checkout start karne mein error aaya."
      );
      setPaying(false);
    }
  };

  const updateSectionTitle = (secId: string, val: string) => {
    setSections((prev) =>
      prev.map((s) => (s.id === secId ? { ...s, title: val } : s))
    );
  };

  const updateSectionMarks = (secId: string, val: string) => {
    setSections((prev) =>
      prev.map((s) => (s.id === secId ? { ...s, sectionMarks: val } : s))
    );
  };

  const updateQuestionNumber = (secId: string, qId: string, val: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === secId
          ? {
              ...s,
              questions: s.questions.map((q) =>
                q.id === qId ? { ...q, number: val } : q
              ),
            }
          : s
      )
    );
  };

  const updateQuestionText = (secId: string, qId: string, val: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === secId
          ? {
              ...s,
              questions: s.questions.map((q) =>
                q.id === qId ? { ...q, text: val } : q
              ),
            }
          : s
      )
    );
  };

  const updateOptionText = (
    secId: string,
    qId: string,
    optIdx: number,
    val: string
  ) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === secId
          ? {
              ...s,
              questions: s.questions.map((q) => {
                if (q.id !== qId) return q;
                const nextOpts = [...q.options];
                nextOpts[optIdx] = val;
                return { ...q, options: nextOpts };
              }),
            }
          : s
      )
    );
  };

  const updateMatchItem = (
    secId: string,
    side: "matchLeft" | "matchRight",
    idx: number,
    val: string
  ) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== secId) return s;
        const arr = [...s[side]];
        arr[idx] = val;
        return { ...s, [side]: arr };
      })
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <style>{`@media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`}</style>

      {/* Top Toolbar */}
      <div className="print:hidden sticky top-0 z-10 border-b bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/" className="font-semibold text-blue-600 hover:underline">
            PaperPilot AI
          </Link>
          <span className="text-slate-300">|</span>
          <span className="text-sm font-medium">Paper Scanner & Formatter</span>
          {quota && (
            <span className="rounded-full bg-slate-100 border px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {quota.planType === "free"
                ? `Free Today: ${quota.dailyCount}/${quota.limit}`
                : `Pro (${quota.planType}): Unlimited`}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => setShowUpgradeModal(true)}
            className="rounded border border-emerald-600 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            Upgrade Plan (₹200/mo)
          </button>

          <span className="text-slate-600 font-medium">Font Size:</span>
          <button
            type="button"
            onClick={() => setFontSize((prev) => Math.max(12, prev - 1))}
            className="rounded border bg-slate-50 px-2.5 py-1 font-semibold hover:bg-slate-100"
          >
            -
          </button>
          <span className="min-w-[44px] text-center font-semibold">
            {fontSize}px
          </span>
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

      {/* Upgrade Plans Modal (₹200/month & ₹2,000/year) */}
      {showUpgradeModal && (
        <div className="print:hidden fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl space-y-4 border">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Unlimited Papers Plan
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Free plan mein roz 3 papers milte hain. Unlimited ke liye plan chunein:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedPlan("monthly")}
                className={`rounded-lg border p-3 text-left transition ${
                  selectedPlan === "monthly"
                    ? "border-blue-600 bg-blue-50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="text-xs font-semibold text-blue-700">Monthly</div>
                <div className="text-xl font-bold text-slate-900 mt-1">₹200</div>
                <div className="text-[11px] text-slate-600">per month • Unlimited</div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedPlan("yearly")}
                className={`rounded-lg border p-3 text-left transition ${
                  selectedPlan === "yearly"
                    ? "border-blue-600 bg-blue-50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="text-xs font-semibold text-emerald-700">Yearly</div>
                <div className="text-xl font-bold text-slate-900 mt-1">₹2,000</div>
                <div className="text-[11px] text-slate-600">per year • Unlimited</div>
              </button>
            </div>

            <div className="rounded-lg bg-slate-50 border p-3 text-xs text-slate-600 space-y-1">
              <div>
                Selected:{" "}
                <strong className="text-slate-900">
                  {selectedPlan === "monthly" ? "Monthly — ₹200" : "Yearly — ₹2,000"}
                </strong>
              </div>
              <div>
                Razorpay checkout (UPI / Card / Netbanking) ke zariye payment verify hote hi unlimited papers turant unlock ho jaayenge.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="rounded border px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                disabled={paying}
                onClick={handleUpgradeCheckout}
                className="rounded bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {paying
                  ? "Opening Checkout..."
                  : `Continue with ${selectedPlan === "monthly" ? "₹200" : "₹2,000"}`}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-6xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Upload & Header Theme Panel */}
        <div className="print:hidden lg:col-span-4 space-y-3 bg-white p-4 rounded-lg border shadow-sm h-fit text-sm">
          <h2 className="text-base font-semibold">Header & Scan Photos</h2>

          <div className="rounded-lg border p-3 bg-slate-50 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">
                School Header Banner
              </span>
              {headerImageUrl && (
                <button
                  type="button"
                  onClick={() => setHeaderImageUrl("")}
                  className="text-xs text-red-600 hover:underline"
                >
                  Remove Header
                </button>
              )}
            </div>

            <label className="inline-block cursor-pointer rounded border bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100">
              {headerImageUrl
                ? "Change Header Banner"
                : "+ Upload Header Banner"}
              <input
                type="file"
                accept="image/*"
                onChange={handleHeaderImageChange}
                className="hidden"
              />
            </label>

            <div className="pt-1 border-t flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={matchHeaderStyle}
                  onChange={(e) => setMatchHeaderStyle(e.target.checked)}
                />
                <span>Match paper frame to header</span>
              </label>

              <input
                type="color"
                value={themeColor}
                onChange={(e) => {
                  setThemeColor(e.target.value);
                  setMatchHeaderStyle(true);
                }}
                title="Header frame colour"
                className="h-6 w-8 cursor-pointer rounded border bg-white p-0.5"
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
            <div className="rounded border border-red-300 bg-red-50 p-2.5 text-xs text-red-700 break-words space-y-1.5">
              <div>{errorMsg}</div>
              {errorMsg.includes("3 free paper limit") && (
                <button
                  type="button"
                  onClick={() => setShowUpgradeModal(true)}
                  className="rounded bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-800"
                >
                  View ₹200 / ₹2,000 Plans
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right A4 Paper Sheet with All-Around Header-Matched Border */}
        <div className="lg:col-span-8">
          <div
            style={{
              fontSize: `${fontSize}px`,
              borderStyle: "solid",
              borderWidth: "3px",
              borderColor: activeAccent,
              borderRadius: "10px",
            }}
            className="bg-white shadow-sm p-6 sm:p-8 min-h-[842px] leading-relaxed"
          >
            {/* Full-Width Header Banner */}
            {headerImageUrl && (
              <div className="w-full mb-5">
                <img
                  src={headerImageUrl}
                  alt="School Header Banner"
                  className="block w-full h-auto"
                />
                <div
                  style={{
                    width: "100%",
                    height: "2px",
                    marginTop: "10px",
                    backgroundColor: activeAccent,
                  }}
                />
              </div>
            )}

            {sections.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-[0.9em] print:hidden">
                Upload header banner & question paper photos on the left, then click
                Scan.
              </div>
            ) : (
              <div className="space-y-7">
                {sections.map((sec) => (
                  <div key={sec.id} className="space-y-3.5">
                    {/* Section Heading + Full-Width Underline + Optional Marks */}
                    <div className="w-full">
                      <div className="w-full flex items-baseline justify-between gap-4 pb-1.5">
                        <div
                          contentEditable
                          suppressContentEditableWarning
                          onBlur={(e) =>
                            updateSectionTitle(
                              sec.id,
                              e.currentTarget.textContent || ""
                            )
                          }
                          style={{ color: activeAccent }}
                          className="flex-1 font-bold uppercase tracking-wide outline-none rounded px-1 focus:ring-1 focus:ring-blue-400"
                        >
                          {sec.title}
                        </div>
                        {sec.sectionMarks && (
                          <div
                            contentEditable
                            suppressContentEditableWarning
                            onBlur={(e) =>
                              updateSectionMarks(
                                sec.id,
                                (e.currentTarget.textContent || "").trim()
                              )
                            }
                            style={{ color: activeAccent }}
                            className="font-semibold shrink-0 outline-none rounded px-1 focus:ring-1 focus:ring-blue-400"
                          >
                            [{sec.sectionMarks}]
                          </div>
                        )}
                      </div>
                      <div
                        style={{
                          width: "100%",
                          height: "1.5px",
                          backgroundColor: activeAccent,
                        }}
                      />
                    </div>

                    {/* Match The Following Layout */}
                    {sec.type === "match" ? (
                      <div className="grid grid-cols-2 gap-14 pt-2 px-2">
                        <div className="space-y-3">
                          {sec.matchLeft.map((item, idx) => (
                            <div
                              key={`left-${idx}`}
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) =>
                                updateMatchItem(
                                  sec.id,
                                  "matchLeft",
                                  idx,
                                  e.currentTarget.textContent || ""
                                )
                              }
                              className="outline-none rounded px-1 focus:ring-1 focus:ring-blue-400"
                            >
                              {item}
                            </div>
                          ))}
                        </div>
                        <div className="space-y-3">
                          {sec.matchRight.map((item, idx) => (
                            <div
                              key={`right-${idx}`}
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) =>
                                updateMatchItem(
                                  sec.id,
                                  "matchRight",
                                  idx,
                                  e.currentTarget.textContent || ""
                                )
                              }
                              className="outline-none rounded px-1 focus:ring-1 focus:ring-blue-400"
                            >
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      /* MCQ / Tick / General Questions */
                      <div className="space-y-4 pt-1">
                        {sec.questions.map((q, idx) => (
                          <div key={q.id} className="space-y-1.5">
                            <div className="flex items-baseline justify-between gap-3">
                              <div className="flex items-baseline gap-2.5 flex-1">
                                <span
                                  contentEditable
                                  suppressContentEditableWarning
                                  onBlur={(e) =>
                                    updateQuestionNumber(
                                      sec.id,
                                      q.id,
                                      (
                                        e.currentTarget.textContent || ""
                                      ).trim()
                                    )
                                  }
                                  style={{ color: activeAccent }}
                                  className="w-7 text-right font-semibold shrink-0 outline-none rounded focus:ring-1 focus:ring-blue-400"
                                >
                                  {q.number || `${idx + 1}`}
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

                              {/* Tick Box for Tick/True-False Questions */}
                              {sec.type === "tick" && (
                                <span
                                  aria-label="Tick Box"
                                  style={{
                                    borderStyle: "solid",
                                    borderWidth: "2px",
                                    borderColor: activeAccent,
                                  }}
                                  className="inline-block h-5 w-5 shrink-0 rounded-sm self-center"
                                />
                              )}

                              {/* Marks only when explicitly present */}
                              {q.marks && (
                                <span
                                  style={{ color: activeAccent }}
                                  className="font-medium shrink-0"
                                >
                                  [{q.marks}]
                                </span>
                              )}
                            </div>

                            {/* MCQ Options on Next Line(s) */}
                            {sec.type === "mcq" && q.options.length > 0 && (
                              <div className="pl-9 pr-2 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5">
                                {q.options.map((opt, optIdx) => (
                                  <div
                                    key={`opt-${q.id}-${optIdx}`}
                                    contentEditable
                                    suppressContentEditableWarning
                                    onBlur={(e) =>
                                      updateOptionText(
                                        sec.id,
                                        q.id,
                                        optIdx,
                                        e.currentTarget.textContent || ""
                                      )
                                    }
                                    className="outline-none rounded px-1 focus:ring-1 focus:ring-blue-400"
                                  >
                                    {opt}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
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