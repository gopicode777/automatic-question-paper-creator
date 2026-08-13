"use client";

import { useExamStore } from "@/store/examStore";

export default function Step5ModuleCOMapping() {
  const { modules, cos, moduleCoMap, toggleModuleCoMapping, setPrimaryCo } = useExamStore();

  if (modules.length === 0 || cos.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Add modules (Step 3) and Course Outcomes (Step 4) first, then map them here.
      </p>
    );
  }

  const mappingFor = (moduleId: string, coId: string) =>
    moduleCoMap.find((m) => m.moduleId === moduleId && m.coId === coId);

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-bold text-slate-700">Module → Course Outcome Mapping</h3>
      <p className="text-xs text-slate-500">
        Check any CO a module maps to. Click a checked cell&apos;s star to mark it the module&apos;s{" "}
        <strong>primary</strong> CO — this is what the AI uses by default when generating questions
        for that module.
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
                <td className="px-3 py-2 font-medium">{mod.moduleName || `Module ${mod.moduleNumber}`}</td>
                {cos.map((co) => {
                  const mapping = mappingFor(mod.id, co.id);
                  return (
                    <td key={co.id} className="px-3 py-2 text-center">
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
