import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const MODEL_NAME = "gemini-3.5-flash-lite";

function extractJsonObject(raw: string) {
  const cleaned = raw
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error(
      `Model did not return a valid JSON object. Preview: ${cleaned.slice(0, 120)}`
    );
  }

  const jsonSlice = cleaned.slice(firstBrace, lastBrace + 1);
  return JSON.parse(jsonSlice);
}

function isRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("high demand")
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithRetry(
  ai: GoogleGenAI,
  contents: Array<string | { inlineData: { data: string; mimeType: string } }>
) {
  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config: {
          responseMimeType: "application/json",
        },
      });
    } catch (err) {
      lastError = err;
      if (!isRetryableError(err)) {
        throw err;
      }
      if (attempt < 2) {
        await sleep(1500 * (attempt + 1));
      }
    }
  }

  throw lastError;
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing in environment variables." },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const files = formData.getAll("images") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: "Please upload at least one page image." },
        { status: 400 }
      );
    }

    const imageParts = await Promise.all(
      files.map(async (file) => {
        const bytes = Buffer.from(await file.arrayBuffer());
        return {
          inlineData: {
            data: bytes.toString("base64"),
            mimeType: file.type || "image/jpeg",
          },
        };
      })
    );

    const prompt = `Extract the exam questions cleanly from these ${files.length} uploaded page images in order.
Do NOT invent extra metadata lines like Exam/Class/Subject/Time/MM unless they are part of a question.
Do NOT output markdown bullets or dashes outside JSON.
Classify each section's "type" as one of:
- "mcq" (for multiple choice questions: put question in "text" and options in "options": ["(a) ...", "(b) ...", "(c) ...", "(d) ..."])
- "tick" (for tick/cross or true/false statements: put each statement in "text")
- "match" (for match the following: put left items in "matchLeft" and right items in "matchRight")
- "general" (for fill in the blanks, short answers, or standard questions)

Also provide "sectionMarks" for the section if shown (e.g. "5"), and keep individual question "marks" empty ("") when a section has sub-parts with uniform marks.

Return ONLY valid JSON with this exact shape:
{
  "sections": [
    {
      "title": "Q.1 CHOOSE THE CORRECT ANSWER",
      "type": "mcq",
      "sectionMarks": "5",
      "questions": [
        {
          "number": "I",
          "text": "Question text here",
          "options": ["(a) Option 1", "(b) Option 2", "(c) Option 3", "(d) Option 4"],
          "marks": ""
        }
      ],
      "matchLeft": [],
      "matchRight": []
    }
  ]
}`;

    const ai = new GoogleGenAI({ apiKey });
    const response = await generateWithRetry(ai, [...imageParts, prompt]);

    const rawText = response.text || "";
    const parsed = extractJsonObject(rawText);

    return NextResponse.json(parsed);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to scan and parse question paper.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}