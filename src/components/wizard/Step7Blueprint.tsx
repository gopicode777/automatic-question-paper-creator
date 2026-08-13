"use client";

import { useExamStore, examStateSnapshot } from "@/store/examStore";
import { buildBlueprint, blueprintTotalMarks } from "@/lib/blueprint";
import type { BTLLevel } from "@/lib/types";

const BTL_LEVELS: BTLLevel[] = ["L1", "L2", "L3", "L4", "L5", "L6"];

export default function Step7Blueprint() {
  const store = useExamStore();
  const {
    btlEnabled, setBtlEnabled, btlDistribution, setBtlDistribution,
    difficultyDistribution, setDifficultyDistribution, blueprint, setBlueprint,
    modules, cos,
  } = store;

  const handleBuild = () => {
    const snapshot = examStateSnapshot(store as any);
    const built = buildBlueprint(snapshot);
    setBlueprint(built);
  };

  const moduleName = (id: string | null) => modules.find((m) => m.id === id)?.moduleName || "—";
  const coCode = (id: string | null) => cos.find((c) => c.id === id)?.code || "—";

  return (
    <div className="space-y-6">
      <div className="card">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={btlEnabled} onChange={(e) => setBtlEnabled(e.target.checked)} />
          Enable BTL (Bloom&apos;s Taxonomy) Mapping
        </label>
        {btlEnabled && (
          <div className="mt-3 grid grid-cols-6 gap-2">
            {BTL_LEVELS.map((l) => (
              <div key={l}>
                <label className="label">{l}</label>
                <input
                  type="number"
                  className="input"
                  value={btlDistribution[l] ?? ""}
                  placeholder="%"
                  onChange={(e) =>
                    setBtlDistribution({ ...btlDistribution, [l]: Number(e.target.value) || 0 })
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h4 className="mb-2 text-sm font-bold text-slate-700">Difficulty Distribution</h4>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label">Easy %</label>
            <input
              type="number"
              className="input"
              value={difficultyDistribution.easy}
              onChange={(e) => setDifficultyDistribution({ ...difficultyDistribution, easy: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="label">Medium %</label>
            <input
              type="number"
              className="input"
              value={difficultyDistribution.medium}
              onChange={(e) => setDifficultyDistribution({ ...difficultyDistribution, medium: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="label">Hard %</label>
            <input
              type="number"
              className="input"
              value={difficultyDistribution.hard}
              onChange={(e) => setDifficultyDistribution({ ...difficultyDistribution, hard: Number(e.target.value) })}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-700">Question Blueprint</h3>
        <button className="btn-primary" onClick={handleBuild}>
          Build / Rebuild Blueprint
        </button>
      </div>

      {blueprint.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-2 text-left">Q.No</th>
                <th className="px-3 py-2 text-left">Module</th>
                <th className="px-3 py-2 text-right">Marks</th>
                <th className="px-3 py-2 text-center">CO</th>
                <th className="px-3 py-2 text-center">BTL</th>
                <th className="px-3 py-2 text-center">Difficulty</th>
              </tr>
            </thead>
            <tbody>
              {blueprint.map((b) => (
                <tr key={b.id} className="border-t border-slate-100">
                  <td className="px-3 py-2">{b.questionNumber}</td>
                  <td className="px-3 py-2">{moduleName(b.moduleId)}</td>
                  <td className="px-3 py-2 text-right">{b.marks}</td>
                  <td className="px-3 py-2 text-center">{coCode(b.coId)}</td>
                  <td className="px-3 py-2 text-center">{b.btl || "—"}</td>
                  <td className="px-3 py-2 text-center">{b.difficulty}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-slate-200 px-3 py-2 text-right text-sm font-semibold">
            Blueprint Total: {blueprintTotalMarks(blueprint)} marks
          </div>
        </div>
      )}
    </div>
  );
}
