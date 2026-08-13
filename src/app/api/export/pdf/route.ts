import { NextRequest, NextResponse } from "next/server";
import { buildQuestionPaperHtml } from "@/lib/pdf/template";
import { renderHtmlToPdf } from "@/lib/pdf/renderPdf";
import type { ExamState } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const exam = body.exam as ExamState;
    if (!exam) return NextResponse.json({ error: "Missing `exam` in request body" }, { status: 400 });

    const html = buildQuestionPaperHtml(exam, exam.questions);
    const pdf = await renderHtmlToPdf(html);

    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${(exam.details.subjectCode || "question-paper")}.pdf"`,
      },
    });
  } catch (err: any) {
    console.error("export/pdf error:", err);
    return NextResponse.json({ error: err.message || "PDF export failed" }, { status: 500 });
  }
}
