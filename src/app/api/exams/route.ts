import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ExamState } from "@/lib/types";

export const runtime = "nodejs";

/**
 * This route persists the wizard's in-progress ExamState as a single JSON
 * blob on the Exam row's related tables are intentionally NOT fully
 * normalized here for brevity — the scaffold favors "save the whole
 * state, reload the whole state" so the wizard works end-to-end.
 *
 * TODO (Claude Code): normalize into Module/CourseOutcome/ModuleCO/MarkType/
 * PaperSection/BlueprintItem/Question rows per prisma/schema.prisma for
 * querying, the Question Bank, and Previous Papers views.
 */

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (id) {
    const exam = await prisma.exam.findUnique({ where: { id } });
    if (!exam) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(exam);
  }

  const exams = await prisma.exam.findMany({ orderBy: { updatedAt: "desc" }, take: 50 });
  return NextResponse.json(exams);
}

export async function POST(req: NextRequest) {
  try {
    const exam = (await req.json()) as ExamState;

    const saved = await prisma.exam.upsert({
      where: { id: exam.id },
      update: {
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
      },
      create: {
        id: exam.id,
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
      },
    });

    return NextResponse.json(saved);
  } catch (err: any) {
    console.error("exams POST error:", err);
    return NextResponse.json({ error: err.message || "Save failed" }, { status: 500 });
  }
}
