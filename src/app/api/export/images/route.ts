import { NextRequest, NextResponse } from "next/server";
import { buildQuestionPaperHtml } from "@/lib/pdf/template";
import { renderHtmlToPageImages } from "@/lib/pdf/renderImages";
import type { ExamState } from "@/lib/types";

export const runtime = "nodejs";

// Returns a JSON array of base64 PNGs by default (?format=json), or a single
// PNG for the first page (?format=png&page=1) for quick preview use.
export async function POST(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format") || "json";
    const pageParam = Number(searchParams.get("page") || "1");

    const body = await req.json();
    const exam = body.exam as ExamState;
    if (!exam) return NextResponse.json({ error: "Missing `exam` in request body" }, { status: 400 });

    const html = buildQuestionPaperHtml(exam, exam.questions);
    const images = await renderHtmlToPageImages(html);

    if (format === "png") {
      const idx = Math.min(Math.max(pageParam - 1, 0), images.length - 1);
      return new NextResponse(new Uint8Array(images[idx]), {
        headers: {
          "Content-Type": "image/png",
          "Content-Disposition": `inline; filename="page-${idx + 1}.png"`,
        },
      });
    }

    return NextResponse.json({
      pageCount: images.length,
      pages: images.map((buf, i) => ({
        page: i + 1,
        filename: `question-paper-page-${i + 1}.png`,
        base64: buf.toString("base64"),
      })),
    });
    // TODO: for a real ZIP download, pipe `pages` through a library like
    // `archiver` or `jszip` and stream a .zip response instead of JSON.
  } catch (err: any) {
    console.error("export/images error:", err);
    return NextResponse.json({ error: err.message || "Image export failed" }, { status: 500 });
  }
}
