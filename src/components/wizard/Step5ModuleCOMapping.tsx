"use client";

import { useState } from "react";
import { useExamStore } from "@/store/examStore";

export default function Step5ModuleCOMapping() {
  const { modules, cos, moduleCoMap, toggleModuleCoMapping, setPrimaryCo, setModuleCoMap } = useExamStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});

  if (modules.length === 0 || cos.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Add modules (Step 3) and Course Outcomes (Step 4) first, then map them here.
      </p>
    );
  }

  const mappingFor = (moduleId: string, coId: string) =>
    moduleCoMap.find((m) => m.moduleId === moduleId && m.coId === coId);

  async function handleAutoMap() {
    if (
      moduleCoMap.length > 0 &&
      !confirm("This replaces the current mapping with an AI-suggested one. You can still edit it manually after. Continue?")
    ) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/co-mapping/auto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modules, cos }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Auto-mapping failed");
      setModuleCoMap(data.mapping);
      setReasons(data.reasons || {});
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-700">Module → Course Outcome Mapping</h3>
          <p className="mt-1 text-xs text-slate-500">
            Check any CO a module maps to. Click a checked cell&apos;s star to mark it the
            module&apos;s <strong>primary</strong> CO — this is what the AI uses by default when
            generating questions for that module.
          </p>
        </div>
        <button className="btn-primary shrink-0" onClick={handleAutoMap} disabled={loading}>
          {loading ? "Mapping…" : "🤖 Auto-Map with AI"}
        </button>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
      <p className="text-xs text-slate-400">
        Auto-Map compares each module&apos;s topics against your CO descriptions and picks the
        best-fit primary (and, where genuinely relevant, a secondary) CO. It replaces the mapping
        below — you can still check/uncheck and re-star cells manually afterward.
      </p>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50">
              <th className="border-b border-slate-200 px-3 py-2 text-left">Module</th>
              {cos.map((co) => (
                <th key={co.id} className="border-b border-slate-200 px-3 py-2 text-center">
                  {co.code}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {modules.map((mod) => (
              <tr key={mod.id} className="border-b border-slate-100">
                <td className="px-3 py-2 align-top font-medium">
                  {mod.moduleName || `Module ${mod.moduleNumber}`}
                  {reasons[mod.id] && (
                    <div className="mt-1 text-xs font-normal italic text-slate-400">
                      {reasons[mod.id]}
                    </div>
                  )}
                </td>
                {cos.map((co) => {
                  const mapping = mappingFor(mod.id, co.id);
                  return (
                    <td key={co.id} className="px-3 py-2 text-center align-top">
                      <div className="flex items-center justify-center gap-1">
                        <input
                          type="checkbox"
                          checked={Boolean(mapping)}
                          onChange={() => toggleModuleCoMapping(mod.id, co.id)}
                        />
                        {mapping && (
                          <button
                            title="Set as primary CO"
                            onClick={() => setPrimaryCo(mod.id, co.id)}
                            className={`text-xs ${mapping.mappingType === "primary" ? "text-amber-500" : "text-slate-300"}`}
                          >
                            ★
                          </button>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
