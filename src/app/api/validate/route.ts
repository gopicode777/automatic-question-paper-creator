import { NextRequest, NextResponse } from "next/server";
import { runFullValidation } from "@/lib/validators";
import type { ExamState } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const exam = body.exam as ExamState;
    const useAiDuplicateConfirmation = body.useAiDuplicateConfirmation !== false;

    if (!exam) {
      return NextResponse.json({ error: "Missing `exam` in request body" }, { status: 400 });
    }

    const summary = await runFullValidation(exam, exam.questions, { useAiDuplicateConfirmation });
    return NextResponse.json(summary);
  } catch (err: any) {
    console.error("validate error:", err);
    return NextResponse.json({ error: err.message || "Validation failed" }, { status: 500 });
  }
}
