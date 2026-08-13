import { v4 as uuid } from "uuid";
import { grokJson } from "../grok";
import type { BlueprintItem, ExamState, GeneratedQuestion } from "../types";

const SYSTEM_PROMPT = `You are an expert university examination question-paper author.
You generate ORIGINAL exam questions strictly from the given syllabus content (module/topic list).

RULES (never break these):
- Only use topics that are explicitly listed for the given module. Never invent syllabus content.
- Do not change the marks, CO, BTL level, or module you are given for each slot — those are fixed.
- Match the requested BTL (Bloom's Taxonomy) level's verb style when a BTL is given
  (L1 Remember: define/list/state, L2 Understand: explain/describe/discuss,
   L3 Apply: apply/demonstrate/use, L4 Analyze: analyze/differentiate/examine,
   L5 Evaluate: evaluate/justify/critique, L6 Create: design/develop/formulate).
- Match the requested difficulty and marks: higher marks -> broader/multi-part question;
  lower marks -> focused, concise question.
- Every question must be phrased in formal university examination style.
- Never produce two questions that test the exact same fact/concept in the same wording.
- Return ONLY valid JSON, no commentary.`;

interface SlotInput {
  slotId: string; // blueprint item id
  questionNumber: string;
  marks: number;
  moduleName: string;
  topics: string[];
  coCode: string | null;
  coDescription: string | null;
  btl: string | null;
  difficulty: string | null;
  questionType: string;
}

function buildSlotInputs(exam: ExamState, blueprint: BlueprintItem[]): SlotInput[] {
  return blueprint.map((item) => {
    const mod = exam.modules.find((m) => m.id === item.moduleId);
    const co = exam.cos.find((c) => c.id === item.coId);
    return {
      slotId: item.id,
      questionNumber: item.questionNumber,
      marks: item.marks,
      moduleName: mod?.moduleName || "General",
      topics: mod?.topics || [],
      coCode: co?.code || null,
      coDescription: co?.description || null,
      btl: item.btl || null,
      difficulty: item.difficulty || null,
      questionType: item.marks <= 3 ? "Short Answer" : "Long Answer / Descriptive",
    };
  });
}

/** Batches slots so a single Grok call doesn't get too large; keeps generation reliable. */
function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export async function generateQuestionsForBlueprint(
  exam: ExamState,
  blueprint: BlueprintItem[],
  opts: { includeReasons?: boolean; batchSize?: number } = {}
): Promise<GeneratedQuestion[]> {
  const slots = buildSlotInputs(exam, blueprint);
  const batches = chunk(slots, opts.batchSize ?? 12);
  const results: GeneratedQuestion[] = [];

  for (const batch of batches) {
    const userPrompt = `Subject: ${exam.details.subjectName} (${exam.details.subjectCode})

Generate one exam question for EACH slot below. Keep strictly within the listed topics for that
slot's module. Do not restate the module name or topic list inside the question text.

Slots:
${JSON.stringify(batch, null, 2)}

Return JSON of this exact shape:
{
  "questions": [
    {
      "slotId": "string, must match the given slotId",
      "text": "string, the exam question",
      ${
        opts.includeReasons
          ? `"coReason": "one short sentence explaining why this CO fits the topic",
      "btlReason": "one short sentence explaining why this BTL fits the question",`
          : ""
      }
    }
  ]
}`;

    const result = await grokJson<{
      questions: Array<{ slotId: string; text: string; coReason?: string; btlReason?: string }>;
    }>([
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ]);

    for (const q of result.questions) {
      const slotMeta = batch.find((s) => s.slotId === q.slotId);
      const blueprintItem = blueprint.find((b) => b.id === q.slotId);
      if (!slotMeta || !blueprintItem) continue;

      results.push({
        id: uuid(),
        blueprintItemId: blueprintItem.id,
        number: blueprintItem.questionNumber,
        text: q.text.trim(),
        marks: blueprintItem.marks,
        moduleId: blueprintItem.moduleId,
        topic: slotMeta.moduleName,
        coId: blueprintItem.coId,
        btl: blueprintItem.btl,
        difficulty: blueprintItem.difficulty,
        questionType: slotMeta.questionType,
        coReason: q.coReason,
        btlReason: q.btlReason,
      });
    }
  }

  // Preserve blueprint order in the final paper.
  results.sort((a, b) => {
    const ai = blueprint.findIndex((bp) => bp.id === a.blueprintItemId);
    const bi = blueprint.findIndex((bp) => bp.id === b.blueprintItemId);
    return ai - bi;
  });

  return results;
}

/** Regenerate a single question (used by the "Regenerate" button in question review). */
export async function regenerateQuestion(
  exam: ExamState,
  blueprintItem: BlueprintItem,
  avoidTexts: string[] = []
): Promise<GeneratedQuestion> {
  const [slot] = buildSlotInputs(exam, [blueprintItem]);
  const result = await grokJson<{ text: string }>([
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Subject: ${exam.details.subjectName}. Generate ONE exam question for this slot:
${JSON.stringify(slot, null, 2)}

Avoid producing anything similar in wording or concept to these existing questions:
${JSON.stringify(avoidTexts)}

Return JSON: {"text": "..."}`,
    },
  ]);

  return {
    id: uuid(),
    blueprintItemId: blueprintItem.id,
    number: blueprintItem.questionNumber,
    text: result.text.trim(),
    marks: blueprintItem.marks,
    moduleId: blueprintItem.moduleId,
    coId: blueprintItem.coId,
    btl: blueprintItem.btl,
    difficulty: blueprintItem.difficulty,
    questionType: slot.questionType,
  };
}
