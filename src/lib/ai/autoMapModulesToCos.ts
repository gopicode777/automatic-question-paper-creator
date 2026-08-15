import { grokJson } from "../grok";
import type { ModuleItem, CourseOutcomeItem, ModuleCoMapping } from "../types";

const SYSTEM_PROMPT = `You are an academic curriculum-mapping expert for university engineering/science
courses. Given a list of syllabus modules (with their topics) and a list of Course Outcomes (COs)
with descriptions, determine which CO each module's content best supports.

RULES:
- Base your mapping ONLY on genuine conceptual overlap between the module's topics and the CO's
  description — never map arbitrarily or just to balance counts evenly.
- Every module must get exactly ONE primary CO (the single best match).
- A module MAY also get ONE secondary CO if a second CO is also clearly and meaningfully relevant
  (don't force a secondary CO if there isn't a genuine second match).
- Every CO should ideally be used as a primary CO for at least one module where possible, but
  correctness of the match matters more than even coverage.
- Return ONLY valid JSON, no commentary.`;

interface AutoMapResult {
  mappings: Array<{
    moduleId: string;
    primaryCoId: string;
    secondaryCoId?: string | null;
    reason?: string;
  }>;
}

export async function autoMapModulesToCos(
  modules: ModuleItem[],
  cos: CourseOutcomeItem[]
): Promise<{ mapping: ModuleCoMapping[]; reasons: Record<string, string> }> {
  if (modules.length === 0 || cos.length === 0) {
    return { mapping: [], reasons: {} };
  }

  const modulePayload = modules.map((m) => ({
    id: m.id,
    name: m.moduleName,
    description: m.description,
    topics: m.topics,
  }));
  const coPayload = cos.map((c) => ({ id: c.id, code: c.code, description: c.description }));

  const result = await grokJson<AutoMapResult>([
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Modules:\n${JSON.stringify(modulePayload, null, 2)}

Course Outcomes:\n${JSON.stringify(coPayload, null, 2)}

Return JSON of this exact shape:
{
  "mappings": [
    {
      "moduleId": "string, must match a given module id",
      "primaryCoId": "string, must match a given CO id",
      "secondaryCoId": "string or null, must match a given CO id if present",
      "reason": "one short sentence explaining the match"
    }
  ]
}`,
    },
  ]);

  const mapping: ModuleCoMapping[] = [];
  const reasons: Record<string, string> = {};

  for (const m of result.mappings) {
    if (!m.moduleId || !m.primaryCoId) continue;
    mapping.push({ moduleId: m.moduleId, coId: m.primaryCoId, mappingType: "primary" });
    if (m.reason) reasons[m.moduleId] = m.reason;

    if (m.secondaryCoId && m.secondaryCoId !== m.primaryCoId) {
      mapping.push({ moduleId: m.moduleId, coId: m.secondaryCoId, mappingType: "secondary" });
    }
  }

  return { mapping, reasons };
}
