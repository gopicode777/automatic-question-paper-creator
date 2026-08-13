import { NextRequest, NextResponse } from "next/server";
import { buildBlueprint } from "@/lib/blueprint";
import { generateQuestionsForBlueprint } from "@/lib/ai/generateQuestions";
import type { ExamState } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const exam = body.exam as ExamState;
    const includeReasons = Boolean(body.includeReasons);

    if (!exam) {
      return NextResponse.json({ error: "Missing `exam` in request body" }, { status: 400 });
    }
    if (!exam.modules?.length) {
      return NextResponse.json({ error: "Add at least one module before generating." }, { status: 400 });
    }
    if (!exam.cos?.length) {
      return NextResponse.json({ error: "Configure at least one Course Outcome before generating." }, { status: 400 });
    }
    if (!exam.sections?.length) {
      return NextResponse.json({ error: "Configure at least one paper section before generating." }, { status: 400 });
    }

    // Step 1: deterministic blueprint (module/CO/marks/BTL/difficulty per slot) — no AI involved.
    const blueprint = buildBlueprint(exam);

    // Step 2: AI fills in only the question TEXT for each already-specified slot.
    const questions = await generateQuestionsForBlueprint(
      { ...exam, blueprint },
      blueprint,
      { includeReasons }
    );

    return NextResponse.json({ blueprint, questions });
  } catch (err: any) {
    console.error("questions/generate error:", err);
    return NextResponse.json({ error: err.message || "Question generation failed" }, { status: 500 });
  }
}
