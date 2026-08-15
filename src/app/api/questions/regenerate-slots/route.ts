import { NextRequest, NextResponse } from "next/server";
import { generateQuestionsForBlueprint } from "@/lib/ai/generateQuestions";
import type { ExamState, BlueprintItem } from "@/lib/types";

export const runtime = "nodejs";

/**
 * Regenerates question TEXT for a small, specific set of blueprint slots —
 * used when a teacher edits a question's split pattern (Step 9) after
 * generation, so only the affected question(s) get new AI text instead of
 * re-running the whole paper.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const exam = body.exam as ExamState;
    const slots = body.slots as BlueprintItem[];

    if (!exam) return NextResponse.json({ error: "Missing `exam` in request body" }, { status: 400 });
    if (!slots || slots.length === 0) {
      return NextResponse.json({ error: "Missing `slots` (blueprint items to regenerate)" }, { status: 400 });
    }

    const questions = await generateQuestionsForBlueprint(exam, slots, { includeReasons: true });
    return NextResponse.json({ questions });
  } catch (err: any) {
    console.error("questions/regenerate-slots error:", err);
    return NextResponse.json({ error: err.message || "Regeneration failed" }, { status: 500 });
  }
}
