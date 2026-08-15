import { NextRequest, NextResponse } from "next/server";
import { autoMapModulesToCos } from "@/lib/ai/autoMapModulesToCos";
import type { ModuleItem, CourseOutcomeItem } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const modules = body.modules as ModuleItem[];
    const cos = body.cos as CourseOutcomeItem[];

    if (!modules?.length) {
      return NextResponse.json({ error: "Add at least one module first (Step 3)." }, { status: 400 });
    }
    if (!cos?.length) {
      return NextResponse.json({ error: "Add at least one Course Outcome first (Step 4)." }, { status: 400 });
    }

    const { mapping, reasons } = await autoMapModulesToCos(modules, cos);
    return NextResponse.json({ mapping, reasons });
  } catch (err: any) {
    console.error("co-mapping/auto error:", err);
    return NextResponse.json({ error: err.message || "Auto-mapping failed" }, { status: 500 });
  }
}
