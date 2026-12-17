import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

interface ScanImageInput {
  imageBase64: string;
  mimeType: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const schoolName: string = body?.schoolName || "";

    let images: ScanImageInput[] = [];
    if (Array.isArray(body?.images) && body.images.length > 0) {
      images = body.images.filter(
        (img: unknown): img is ScanImageInput =>
          typeof img === "object" &&
          img !== null &&
          typeof (img as ScanImageInput).imageBase64 === "string" &&
          typeof (img as ScanImageInput).mimeType === "string"
      );
    } else if (
      typeof body?.imageBase64 === "string" &&
      typeof body?.mimeType === "string"
    ) {
      images = [{ imageBase64: body.imageBase64, mimeType: body.mimeType }];
    }

    if (images.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one question paper image." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured." },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `You are a school examination paper digitizer. Read all ${images.length} image(s) in order from page 1 to the last page.

Extract the exam metadata and the question paper body separately using these exact markers:

[[SCHOOL]]: <school name if shown, else "">
[[ADDRESS]]: <address/cluster/block/district if shown, else "">
[[EXAM]]: <exam name if shown, else "">
[[SUBJECT]]: <subject if shown, else "">
[[CLASS]]: <class if shown, else "">
[[MM]]: <maximum marks if shown, else "">
[[TIME]]: <time allowed if shown, else "">
[[INSTRUCTIONS]]: <only real general instructions separated by " ; " if shown, else "">
[[PAPER_START]]
<write ONLY the sections, headings, and questions in order here>
[[PAPER_END]]

Formatting rules for [[PAPER_START]] ... [[PAPER_END]]:
- Never output words like PAPER_BODY_START, PAPER_BODY_END, [[PAPER_START]], [[PAPER_END]], or [[...]] inside the paper or instructions.
- Do NOT repeat school name, address, exam name, subject, class, MM, time, or general instructions inside the paper body.
- Put section or question group headings on their own line (for example: "Q.1 Choose the correct answer").
- If a section heading or question has marks like (5) or [5], put them cleanly at the end of that line as [5].
- For Match the Following questions: put the heading on its own line, and put each row pair on its own line separated by " || " like:
  1. Left Item || Right Item
- For MCQ options: put each option starting with (a), (b), (c), (d) clearly separated by " | " on a line right below its question, like:
  (a) Option 1 | (b) Option 2 | (c) Option 3 | (d) Option 4
- For True / False or Correct / Incorrect questions: put the section heading on its own line, and put each statement on its own line starting with its number (e.g. "1. Statement text").
- For fill-in-the-blanks, use clean underscores like "______" and never use backslashes or pipes like "\\_|_".
- Do NOT use symbols like *, #, **, __, ~, •, ✦, or emojis anywhere in the paper body.`;

    const parts: Array<
      | { inlineData: { data: string; mimeType: string } }
      | { text: string }
    > = images.map((img) => ({
      inlineData: {
        data: img.imageBase64,
        mimeType: img.mimeType,
      },
    }));

    parts.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          role: "user",
          parts,
        },
      ],
    });

    const rawOutput = response.text || "";
    if (!rawOutput.trim()) {
      return NextResponse.json(
        { error: "Could not extract text from the uploaded image(s)." },
        { status: 422 }
      );
    }

    function extractMarker(markerName: string): string {
      const match = rawOutput.match(
        new RegExp(`\\[\\[${markerName}\\]\\]:\\s*(.*)`, "i")
      );
      if (!match) return "";
      const val = match[1].trim();
      if (/^paper_body_(start|end)$/i.test(val) || /^\[\[.*\]\]$/.test(val)) {
        return "";
      }
      return val;
    }

    const bodyMatch = rawOutput.match(
      /\[\[PAPER_START\]\]([\s\S]*?)\[\[PAPER_END\]\]/i
    );
    const paper = (bodyMatch ? bodyMatch[1] : rawOutput)
      .replace(/\[\[[A-Z_]+\]\]:?[^\n]*/gi, "")
      .replace(/PAPER_BODY_(START|END)/gi, "")
      .trim();

    if (!paper) {
      return NextResponse.json(
        { error: "Could not extract questions from the uploaded image(s)." },
        { status: 422 }
      );
    }

    const rawInstructions = extractMarker("INSTRUCTIONS");
    const instructions = rawInstructions
      ? rawInstructions
          .split(/\s*;\s*/)
          .map((s) => s.trim())
          .filter(
            (s) =>
              Boolean(s) &&
              !/^paper_body_(start|end)$/i.test(s) &&
              !/^\[\[.*\]\]$/.test(s)
          )
      : [];

    return NextResponse.json({
      paper,
      meta: {
        schoolName: schoolName || extractMarker("SCHOOL"),
        address: extractMarker("ADDRESS"),
        exam: extractMarker("EXAM"),
        subject: extractMarker("SUBJECT"),
        className: extractMarker("CLASS"),
        marks: extractMarker("MM"),
        duration: extractMarker("TIME"),
        instructions,
      },
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to scan question paper.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}