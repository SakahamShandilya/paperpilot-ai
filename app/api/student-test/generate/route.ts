import { NextResponse } from "next/server";

export const maxDuration = 60;

type QuestionType = "mcq" | "case_study" | "short" | "long";
type PaperFormatOption = "mixed" | "mcq" | "case_study" | "short" | "long";

type TestRequestBody = {
  studentName?: string;
  board?: string;
  standard?: string;
  subject?: string;
  syllabus?: string;
  paperFormat?: PaperFormatOption;
  questionCount?: number;
  startId?: number;
  strictSyllabusOnly?: boolean;
  pyqInspired?: boolean;
};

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

type GeminiResponse = {
  error?: { message?: string };
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
};

const MODELS_TO_TRY = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isAllTopicsRequest(syllabus: string): boolean {
  const normalized = syllabus.trim().toLowerCase();
  return [
    "all",
    "full",
    "all topics",
    "all chapters",
    "full syllabus",
    "complete syllabus",
    "whole syllabus",
    "pura syllabus",
    "poora syllabus",
  ].includes(normalized);
}

function getDefaultBoardSyllabus(
  board: string,
  standard: string,
  subject: string
): string {
  const b = board.toLowerCase();
  const c = standard.toLowerCase();
  const s = subject.toLowerCase();

  if (
    b.includes("cbse") &&
    (c.includes("10") || c.includes("x")) &&
    (s.includes("math") || s.includes("maths"))
  ) {
    return [
      "Real Numbers",
      "Polynomials",
      "Pair of Linear Equations in Two Variables",
      "Quadratic Equations",
      "Arithmetic Progressions",
      "Triangles",
      "Coordinate Geometry",
      "Introduction to Trigonometry",
      "Some Applications of Trigonometry",
      "Circles",
      "Areas Related to Circles",
      "Surface Areas and Volumes",
      "Statistics",
      "Probability",
    ].join(", ");
  }

  return `Complete official ${board} ${standard} ${subject} curriculum chapters and core topics.`;
}

function extractQuestionsFromText(rawText: string): GeneratedQuestion[] | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const stripped = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const candidates = [stripped];
  const firstBrace = stripped.indexOf("{");
  const lastBrace = stripped.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(stripped.slice(firstBrace, lastBrace + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as {
        questions?: GeneratedQuestion[];
      };
      if (Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        return parsed.questions;
      }
    } catch {
      // Try next candidate
    }
  }

  return null;
}

function describeFetchError(err: unknown): string {
  if (!(err instanceof Error)) return "Unknown network error";
  const cause = (err as Error & { cause?: { code?: string; message?: string } })
    .cause;
  const code = cause?.code ? ` (${cause.code})` : "";
  if (err.name === "AbortError") {
    return `Request timed out after 45s${code}`;
  }
  return `${err.message || "Fetch failed"}${code}`;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as TestRequestBody;
    const studentName = (body.studentName || "Student").trim();
    const board = (body.board || "CBSE").trim();
    const standard = (body.standard || "Class 10").trim();
    const subject = (body.subject || "Science").trim();
    const rawSyllabus = (body.syllabus || "").trim();
    const paperFormat: PaperFormatOption = body.paperFormat || "mixed";
    const questionCount = Math.min(
      Math.max(Number(body.questionCount) || 10, 5),
      20
    );
    const startId = Math.max(Number(body.startId) || 1, 1);
    const strictSyllabusOnly = body.strictSyllabusOnly !== false;
    const pyqInspired = body.pyqInspired !== false;

    if (!rawSyllabus) {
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

    const allTopicsMode = isAllTopicsRequest(rawSyllabus);
    const effectiveSyllabus = allTopicsMode
      ? getDefaultBoardSyllabus(board, standard, subject)
      : rawSyllabus;

    const formatInstruction =
      paperFormat === "mixed"
        ? "Create a balanced Mock Test Question Paper batch mixing mcq (1 mark), case_study (4 marks), short (2-3 marks), and long (5 marks)."
        : `Every question must have type "${paperFormat}" matching ${board} ${standard} marking scheme.`;

    const prompt = [
      `Create ${questionCount} exam practice questions (numbering IDs from ${startId} to ${
        startId + questionCount - 1
      }) for ${board} ${standard} (${subject}). Student name on paper: ${studentName}.`,
      formatInstruction,
      strictSyllabusOnly
        ? "STRICT SYLLABUS LOCK: Use ONLY topics, chapters, and subtopics present in the Syllabus below. Do NOT include out-of-board or external topics."
        : "Focus primarily on the Syllabus below.",
      allTopicsMode
        ? `User entered "${rawSyllabus}", so cover the full ${board} ${standard} ${subject} syllabus evenly across chapters.`
        : "",
      pyqInspired
        ? "Model question phrasing, difficulty, and competency/application style after past board exam trends (PYQ-style mock questions; do not fabricate official exam year citations)."
        : "",
      `Syllabus:\n${effectiveSyllabus}`,
      `For short, long, and case_study questions, provide concise multi-step solutions in "steps" (Given, Formula/Concept, Calculation, Conclusion). Use clean powers like x^2 or Unicode superscripts without markdown fences.`,
      `Return ONLY valid JSON with this exact shape:
{
  "questions": [
    {
      "id": ${startId},
      "type": "mcq",
      "marks": 1,
      "pyqTag": "PYQ-Style • Competency",
      "question": "string",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "answer": "A) ..."
    }
  ]
}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    let geminiRes: Response | null = null;
    let geminiData: GeminiResponse | null = null;
    const errors: string[] = [];

    for (let i = 0; i < MODELS_TO_TRY.length; i++) {
      const modelName = MODELS_TO_TRY[i];
      const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(modelName) + ":generateContent?key=" + encodeURIComponent(apiKey);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      try {
        geminiRes = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.35,
              maxOutputTokens: 4096,
            },
          }),
        });
      } catch (fetchErr: unknown) {
        clearTimeout(timeoutId);
        errors.push(`${modelName}: ${describeFetchError(fetchErr)}`);
        if (i < MODELS_TO_TRY.length - 1) {
          await sleep(600 + Math.floor(Math.random() * 600));
        }
        continue;
      } finally {
        clearTimeout(timeoutId);
      }

      const rawBodyText = await geminiRes.text();
      try {
        geminiData = JSON.parse(rawBodyText) as GeminiResponse;
      } catch {
        errors.push(`${modelName}: Non-JSON response`);
        if (i < MODELS_TO_TRY.length - 1) {
          await sleep(600 + Math.floor(Math.random() * 600));
          continue;
        }
        return NextResponse.json(
          { error: "Gemini API se invalid response aaya. Dobara try karein." },
          { status: 502 }
        );
      }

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
        await sleep(600 + Math.floor(Math.random() * 600));
      }
    }

    if (!geminiRes || !geminiRes.ok) {
      return NextResponse.json(
        {
          error:
            errors.join(" | ") ||
            geminiData?.error?.message ||
            "Gemini API error aaya.",
        },
        { status: 502 }
      );
    }

    const rawText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const questions = extractQuestionsFromText(rawText);

    if (!questions) {
      return NextResponse.json(
        {
          error: "AI response poora JSON nahi ban paya. Dobara try karein.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ questions });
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