import { NextRequest, NextResponse } from "next/server";
import { analyzeReferenceImage, mergeReferenceLayouts } from "@/lib/ai/analyzeReference";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const files = form.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No reference paper file(s) provided" }, { status: 400 });
    }

    const layouts = [];
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        // For simplicity the scaffold analyzes image uploads directly.
        // TODO: for PDF references, rasterize each page to PNG first (e.g. with
        // pdfjs-dist + node-canvas) then call analyzeReferenceImage per page.
        continue;
      }
      const buf = Buffer.from(await file.arrayBuffer());
      const base64 = buf.toString("base64");
      const layout = await analyzeReferenceImage(base64, file.type);
      layouts.push(layout);
    }

    if (layouts.length === 0) {
      return NextResponse.json(
        { error: "Only image references are analyzed in this scaffold. Convert PDF pages to images first." },
        { status: 400 }
      );
    }

    const merged = mergeReferenceLayouts(layouts);
    return NextResponse.json(merged);
  } catch (err: any) {
    console.error("reference/analyze error:", err);
    return NextResponse.json({ error: err.message || "Reference analysis failed" }, { status: 500 });
  }
}
