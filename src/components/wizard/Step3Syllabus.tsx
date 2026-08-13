"use client";

import { useState } from "react";
import { useExamStore } from "@/store/examStore";

export default function Step3Syllabus() {
  const { modules, setModules, addModule, updateModule, removeModule, setCos, cos } = useExamStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(file: File) {
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/syllabus/extract", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Extraction failed");

      setModules(
        data.modules.map((m: any, i: number) => ({
          id: crypto.randomUUID(),
          moduleNumber: m.moduleNumber ?? i + 1,
          moduleName: m.moduleName,
          description: m.description,
          topics: m.topics || [],
          subtopics: m.subtopics || [],
          priority: 1,
        }))
      );

      if (data.courseOutcomesDetected?.length && cos.length === 0) {
        setCos(
          data.courseOutcomesDetected.map((c: any) => ({
            id: crypto.randomUUID(),
            code: c.code,
            description: c.description,
          }))
        );
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border-2 border-dashed border-slate-300 bg-white p-6 text-center">
        <p className="mb-3 text-sm text-slate-600">Upload Syllabus (PDF, DOCX, JPG, PNG)</p>
        <input
          type="file"
          accept=".pdf,.docx,.jpg,.jpeg,.png"
          onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
          className="mx-auto block text-sm"
        />
        {loading && <p className="mt-2 text-xs text-brand-600">Analyzing syllabus with Grok…</p>}
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-700">AI Syllabus Analysis</h3>
          <button className="btn-secondary text-xs" onClick={() => addModule()}>
            + Add Module
          </button>
        </div>

        <div className="space-y-3">
          {modules.map((m) => (
            <div key={m.id} className="card">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 space-y-2">
                  <input
                    className="input font-semibold"
                    value={m.moduleName}
                    placeholder={`Module ${m.moduleNumber} name`}
                    onChange={(e) => updateModule(m.id, { moduleName: e.target.value })}
                  />
                  <textarea
                    className="input"
                    rows={2}
                    value={m.description}
                    placeholder="Module description"
                    onChange={(e) => updateModule(m.id, { description: e.target.value })}
                  />
                  <input
                    className="input"
                    value={m.topics.join(", ")}
                    placeholder="Topics (comma separated)"
                    onChange={(e) =>
                      updateModule(m.id, { topics: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })
                    }
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="label">Priority</label>
                      <input
                        type="number"
                        className="input"
                        value={m.priority}
                        onChange={(e) => updateModule(m.id, { priority: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="label">Target Marks (optional)</label>
                      <input
                        type="number"
                        className="input"
                        value={m.targetMarks ?? ""}
                        onChange={(e) => updateModule(m.id, { targetMarks: Number(e.target.value) || undefined })}
                      />
                    </div>
                  </div>
                </div>
                <button className="btn-danger" onClick={() => removeModule(m.id)}>
                  Remove
                </button>
              </div>
            </div>
          ))}
          {modules.length === 0 && (
            <p className="text-sm text-slate-400">No modules yet — upload a syllabus or add one manually.</p>
          )}
        </div>
      </div>
    </div>
  );
}
