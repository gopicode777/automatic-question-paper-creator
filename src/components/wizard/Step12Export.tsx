"use client";

import { useState } from "react";
import { useExamStore, examStateSnapshot } from "@/store/examStore";

export default function Step12Export() {
  const store = useExamStore();
  const { details, questions, validation, blueprint } = store;
  const [downloading, setDownloading] = useState(false);

  async function downloadPdf() {
    setDownloading(true);
    try {
      const exam = examStateSnapshot(store as any);
      const res = await fetch("/api/export/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exam }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "PDF export failed");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${details.subjectCode || "question-paper"}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setDownloading(false);
    }
  }

  const totalMarks = questions.reduce((s, q) => (q.number.includes("(b)") ? s : s + q.marks), 0);

  return (
    <div className="space-y-6">
      <div className="card">
        <h3 className="text-lg font-bold">Question Paper Ready {validation?.overallOk ? "✓" : ""}</h3>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>Subject: <strong>{details.subjectName}</strong></div>
          <div>Total Marks: <strong>{totalMarks} / {details.maxMarks}</strong></div>
          <div>Duration: <strong>{details.duration}</strong></div>
          <div>Questions: <strong>{questions.length}</strong></div>
          <div>
            CO Mapping:{" "}
            <strong className={validation?.co.every((c) => c.ok) ? "text-emerald-600" : "text-amber-600"}>
              {validation ? (validation.co.every((c) => c.ok) ? "Valid" : "Needs review") : "Not validated"}
            </strong>
          </div>
          <div>
            Marks:{" "}
            <strong className={validation?.marksOk ? "text-emerald-600" : "text-amber-600"}>
              {validation ? `${validation.marksTotalActual} / ${validation.marksTotalExpected}` : "Not validated"}
            </strong>
          </div>
          <div>
            Duplicate Check:{" "}
            <strong className={validation && validation.duplicates.length === 0 ? "text-emerald-600" : "text-amber-600"}>
              {validation ? (validation.duplicates.length === 0 ? "Passed" : `${validation.duplicates.length} flagged`) : "Not validated"}
            </strong>
          </div>
        </div>

        {!validation?.overallOk && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
            Some validation checks are not passing. You can still export, but review Step 10 first for
            a university-ready paper.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" onClick={downloadPdf} disabled={downloading || questions.length === 0}>
          {downloading ? "Preparing PDF…" : "Export PDF"}
        </button>
        <button className="btn-secondary" disabled title="Available from Step 11 preview">
          Export PNG (see Preview step)
        </button>
        <button className="btn-secondary" disabled title="TODO: implement DOCX export">
          Export DOCX (coming soon)
        </button>
        <button className="btn-secondary" onClick={() => window.print()}>
          Print
        </button>
      </div>

      <p className="text-xs text-slate-400">
        Blueprint slots: {blueprint.length} · Generated questions: {questions.length}
      </p>
    </div>
  );
}
