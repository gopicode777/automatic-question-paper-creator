import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ExamState } from "@/lib/types";

export const runtime = "nodejs";

/**
 * This route persists the wizard's in-progress ExamState as a single JSON
 * blob (`snapshotJson`) alongside a few denormalized scalar fields used for
 * fast list display (college/subject/status/questionCount). The related
 * tables in prisma/schema.prisma are intentionally NOT fully normalized
 * here for brevity — the scaffold favors "save the whole state, reload the
 * whole state" so the wizard, and the Generated Papers list, work
 * end-to-end.
 *
 * TODO (Claude Code): normalize into Module/CourseOutcome/ModuleCO/MarkType/
 * PaperSection/BlueprintItem/Question rows per prisma/schema.prisma for
 * querying, the Question Bank, and richer Previous Papers views.
 */

function scalarFieldsFrom(exam: ExamState) {
  return {
    collegeName: exam.details.collegeName,
    collegeStatus: exam.details.collegeStatus,
    location: exam.details.location,
    department: exam.details.department,
    examType: exam.details.examType,
    examMonth: exam.details.examMonth,
    examYear: exam.details.examYear,
    regulation: exam.details.regulation,
    degree: exam.details.degree,
    programme: exam.details.programme,
    semester: exam.details.semester,
    section: exam.details.section,
    academicYear: exam.details.academicYear,
    subjectCode: exam.details.subjectCode,
    subjectName: exam.details.subjectName,
    commonTo: exam.details.commonTo,
    duration: exam.details.duration,
    maxMarks: exam.details.maxMarks,
    paperCode: exam.details.paperCode,
    btlEnabled: exam.btlEnabled,
    status: exam.status,
    snapshotJson: JSON.stringify(exam),
    questionCount: exam.questions?.length || 0,
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (id) {
    const exam = await prisma.exam.findUnique({ where: { id } });
    if (!exam) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(exam);
  }

  // Return everything (drafts + generated) and let the client filter —
  // drafts are what "Previous Papers" shows, generated ones show in
  // "Generated Papers".
  const exams = await prisma.exam.findMany({ orderBy: { updatedAt: "desc" }, take: 50 });
  return NextResponse.json(exams);
}

export async function POST(req: NextRequest) {
  try {
    const exam = (await req.json()) as ExamState;
    const fields = scalarFieldsFrom(exam);

    const saved = await prisma.exam.upsert({
      where: { id: exam.id },
      update: fields,
      create: { id: exam.id, ...fields },
    });

    return NextResponse.json(saved);
  } catch (err: any) {
    console.error("exams POST error:", err);
    return NextResponse.json({ error: err.message || "Save failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing `id` query param" }, { status: 400 });

    await prisma.exam.delete({ where: { id } });
    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err: any) {
    console.error("exams DELETE error:", err);
    return NextResponse.json({ error: err.message || "Delete failed" }, { status: 500 });
  }
}
