"use client";

import { useExamStore } from "@/store/examStore";

const SPLIT_PRESETS: Record<number, string[]> = {
  16: ["8+8", "10+6", "12+4", "4+4+8", "5+5+6"],
  10: ["5+5", "6+4"],
  12: ["6+6", "8+4"],
};

function parseSplit(s: string): number[] {
  return s.split("+").map((n) => Number(n.trim())).filter((n) => !Number.isNaN(n));
}

export default function Step6Marks() {
  const { sections, addSection, updateSection, removeSection, details } = useExamStore();

  const totalConfigured = sections.reduce((sum, s) => sum + s.questionCount * s.marksEach, 0);

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">Total Marks Target</span>
          <span className="font-bold">{details.maxMarks}</span>
        </div>
        <div className="mt-1 flex items-center justify-between text-sm">
          <span className="text-slate-500">Currently configured across sections</span>
          <span className={totalConfigured === details.maxMarks ? "font-bold text-emerald-600" : "font-bold text-amber-600"}>
            {totalConfigured}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-700">Sections</h3>
        <button className="btn-secondary" onClick={addSection}>
          + Add Section
        </button>
      </div>

      <div className="space-y-4">
        {sections.map((sec) => (
          <div key={sec.id} className="card space-y-3">
            <div className="grid grid-cols-4 gap-3">
              <div>
                <label className="label">Section Name</label>
                <input className="input" value={sec.name} onChange={(e) => updateSection(sec.id, { name: e.target.value })} />
              </div>
              <div>
                <label className="label">Question Count</label>
                <input
                  type="number"
                  className="input"
                  value={sec.questionCount}
                  onChange={(e) => updateSection(sec.id, { questionCount: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="label">Marks Each</label>
                <input
                  type="number"
                  className="input"
                  value={sec.marksEach}
                  onChange={(e) => updateSection(sec.id, { marksEach: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="label">Total</label>
                <input className="input bg-slate-50" disabled value={sec.questionCount * sec.marksEach} />
              </div>
            </div>

            <div>
              <label className="label">Question Type</label>
              <input
                className="input"
                value={sec.questionType || ""}
                placeholder="Short Answer / Long Answer"
                onChange={(e) => updateSection(sec.id, { questionType: e.target.value })}
              />
            </div>

            {sec.marksEach >= 8 && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Mark Split</label>
                  <select
                    className="input"
                    value={sec.splitPattern ? sec.splitPattern.join("+") : ""}
                    onChange={(e) =>
                      updateSection(sec.id, {
                        splitPattern: e.target.value ? parseSplit(e.target.value) : undefined,
                      })
                    }
                  >
                    <option value="">No split — single question</option>
                    {(SPLIT_PRESETS[sec.marksEach] || []).map((p) => (
                      <option key={p} value={p}>
                        {sec.marksEach} = {p}
                      </option>
                    ))}
                    <option value={`${Math.round(sec.marksEach / 2)}+${sec.marksEach - Math.round(sec.marksEach / 2)}`}>
                      Custom (edit values below)
                    </option>
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={sec.orEnabled}
                      onChange={(e) => updateSection(sec.id, { orEnabled: e.target.checked })}
                    />
                    Internal Choice — (a) OR (b)
                  </label>
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button className="btn-danger" onClick={() => removeSection(sec.id)}>
                Remove Section
              </button>
            </div>
          </div>
        ))}
        {sections.length === 0 && (
          <p className="text-sm text-slate-400">No sections yet — click &quot;+ Add Section&quot; (e.g. Part A, Part B).</p>
        )}
      </div>
    </div>
  );
}
