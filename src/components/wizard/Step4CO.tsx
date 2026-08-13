"use client";

import { useExamStore } from "@/store/examStore";

export default function Step4CO() {
  const { cos, addCo, updateCo, removeCo, coDistributionMode, setCoDistributionMode, details } = useExamStore();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-700">Course Outcomes</h3>
          <p className="text-xs text-slate-500">How many Course Outcomes does this subject have?</p>
        </div>
        <button className="btn-secondary" onClick={addCo}>
          + Add CO
        </button>
      </div>

      <div className="space-y-3">
        {cos.map((co) => (
          <div key={co.id} className="card flex items-start gap-3">
            <div className="w-20 shrink-0 pt-1 font-bold text-brand-700">{co.code}</div>
            <div className="flex-1 space-y-2">
              <textarea
                className="input"
                rows={2}
                placeholder={`${co.code} description`}
                value={co.description}
                onChange={(e) => updateCo(co.id, { description: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-2">
                {coDistributionMode === "marks" ? (
                  <div>
                    <label className="label">Target Marks</label>
                    <input
                      type="number"
                      className="input"
                      value={co.targetMarks ?? ""}
                      onChange={(e) => updateCo(co.id, { targetMarks: Number(e.target.value) || undefined })}
                    />
                  </div>
                ) : (
                  <div>
                    <label className="label">Target %</label>
                    <input
                      type="number"
                      className="input"
                      value={co.targetPercent ?? ""}
                      onChange={(e) => updateCo(co.id, { targetPercent: Number(e.target.value) || undefined })}
                    />
                  </div>
                )}
              </div>
            </div>
            <button className="btn-danger" onClick={() => removeCo(co.id)}>
              Remove
            </button>
          </div>
        ))}
        {cos.length === 0 && <p className="text-sm text-slate-400">No COs yet — click &quot;+ Add CO&quot;.</p>}
      </div>

      <div className="card">
        <h4 className="mb-2 text-sm font-bold text-slate-700">CO Distribution Target</h4>
        <div className="flex gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              checked={coDistributionMode === "marks"}
              onChange={() => setCoDistributionMode("marks")}
            />
            Marks Based
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              checked={coDistributionMode === "percentage"}
              onChange={() => setCoDistributionMode("percentage")}
            />
            Percentage Based
          </label>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Max marks for this paper: <strong>{details.maxMarks}</strong>. Target marks/percentages
          across all COs should sum to the paper total.
        </p>
      </div>
    </div>
  );
}
