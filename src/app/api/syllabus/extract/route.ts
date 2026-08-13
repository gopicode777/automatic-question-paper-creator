import { NextRequest, NextResponse } from "next/server";
import { extractSyllabusFromText, extractSyllabusFromImage } from "@/lib/ai/extractSyllabus";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    const rawText = form.get("text") as string | null;

    if (file) {
      const buf = Buffer.from(await file.arrayBuffer());

      if (file.type === "application/pdf") {
        // pdf-parse is CommonJS; dynamic import keeps it out of the client bundle.
        const pdfParse = (await import("pdf-parse")).default;
        const parsed = await pdfParse(buf);
        const result = await extractSyllabusFromText(parsed.text);
        return NextResponse.json(result);
      }

      if (file.type.startsWith("image/")) {
        const base64 = buf.toString("base64");
        const result = await extractSyllabusFromImage(base64, file.type);
        return NextResponse.json(result);
      }

      // DOCX / plain text fallback: treat as UTF-8 text.
      const result = await extractSyllabusFromText(buf.toString("utf-8"));
      return NextResponse.json(result);
    }

    if (rawText && rawText.trim()) {
      const result = await extractSyllabusFromText(rawText);
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "No syllabus file or text provided" }, { status: 400 });
  } catch (err: any) {
    console.error("syllabus/extract error:", err);
    return NextResponse.json({ error: err.message || "Syllabus extraction failed" }, { status: 500 });
  }
}
