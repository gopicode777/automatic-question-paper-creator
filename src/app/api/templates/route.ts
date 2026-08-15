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

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing `id` query param" }, { status: 400 });

    await prisma.template.delete({ where: { id } });
    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err: any) {
    console.error("templates DELETE error:", err);
    return NextResponse.json({ error: err.message || "Delete failed" }, { status: 500 });
  }
}
