import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  const templates = await prisma.template.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(templates);
}

export async function POST(req: NextRequest) {
  try {
    const { name, layout, examId } = await req.json();
    if (!name || !layout) {
      return NextResponse.json({ error: "`name` and `layout` are required" }, { status: 400 });
    }
    const template = await prisma.template.create({
      data: { name, layoutJson: JSON.stringify(layout), examId: examId || null },
    });
    return NextResponse.json(template);
  } catch (err: any) {
    console.error("templates POST error:", err);
    return NextResponse.json({ error: err.message || "Save failed" }, { status: 500 });
  }
}
