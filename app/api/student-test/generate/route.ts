import { NextResponse } from "next/server";

type TestRequestBody = {
  board?: string;
  standard?: string;
  subject?: string;
  syllabus?: string;
  questionCount?: number;
  strictSyllabusOnly?: boolean;
};

type GeneratedQuestion = {
  id: number;
  type: "mcq" | "short" | "long";
  marks: number;
  question: string;
  options?: string[];
  answer: string;
};

type GeminiResponse = {
  error?: { message?: string };
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
};

const MODELS_TO_TRY = [
  "gemini-3.8-flash",
  "gemini-3.5-flash",
  "gemini-2.5-flash",
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as TestRequestBody;
    const board = (body.board || "CBSE").trim();
    const standard = (body.standard || "Class 10").trim();
    const subject = (body.subject || "Science").trim();
    const syllabus = (body.syllabus || "").trim();
    const questionCount = Math.min(
      Math.max(Number(body.questionCount) || 5, 3),
      15
    );
    const strictSyllabusOnly = body.strictSyllabusOnly !== false;

    if (!syllabus) {
      return NextResponse.json(
        { error: "Syllabus ya chapters dena zaroori hai." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY missing hai. .env.local aur Vercel Environment Variables mein GEMINI_API_KEY daalein.",
        },
        { status: 500 }
      );
    }

    const prompt = [
      `Create ${questionCount} exam practice questions for ${board} ${standard} (${subject}).`,
      strictSyllabusOnly
        ? "STRICT SYLLABUS LOCK: Use ONLY topics, chapters, and subtopics explicitly present in the Syllabus below. Do NOT include any out-of-syllabus concepts, chapters, or external facts."
        : "Focus mainly on the Syllabus below.",
      `Syllabus:\n${syllabus}`,
      `Return ONLY valid JSON (no markdown fences) with this exact shape:
{
  "questions": [
    {
      "id": 1,
      "type": "mcq",
      "marks": 1,
      "question": "string",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "answer": "exact matching option string"
    },
    {
      "id": 2,
      "type": "short",
      "marks": 2,
      "question": "string",
      "answer": "concise model answer"
    }
  ]
}`,
    ].join("\n\n");

    let geminiRes: Response | null = null;
    let geminiData: GeminiResponse | null = null;
    const errors: string[] = [];

    for (let i = 0; i < MODELS_TO_TRY.length; i++) {
      const modelName = MODELS_TO_TRY[i];

      geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.3,
            },
          }),
        }
      );

      geminiData = (await geminiRes.json()) as GeminiResponse;
      if (geminiRes.ok) {
        break;
      }

      const rawMsg = String(geminiData?.error?.message || "Unknown Gemini error");
      errors.push(`${modelName}: ${rawMsg}`);

      const msg = rawMsg.toLowerCase();
      const isRetryable =
        geminiRes.status === 429 ||
        geminiRes.status === 503 ||
        msg.includes("high demand") ||
        msg.includes("overloaded") ||
        msg.includes("no longer available") ||
        msg.includes("not found") ||
        msg.includes("not supported");

      if (!isRetryable) {
        break;
      }

      if (i < MODELS_TO_TRY.length - 1) {
        await sleep(600);
      }
    }

    if (!geminiRes || !geminiRes.ok) {
      return NextResponse.json(
        {
          error:
            errors[errors.length - 1] ||
            geminiData?.error?.message ||
            "Gemini API error aaya.",
        },
        { status: 502 }
      );
    }

    const rawText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const cleaned = rawText.replace(/^```json\s*|\s*```$/g, "").trim();
    const parsed = JSON.parse(cleaned) as { questions?: GeneratedQuestion[] };

    if (!Array.isArray(parsed.questions)) {
      return NextResponse.json(
        { error: "AI response valid questions format mein nahi aaya." },
        { status: 500 }
      );
    }

    return NextResponse.json({ questions: parsed.questions });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Test generate karne mein error aaya.",
      },
      { status: 500 }
    );
  }
}