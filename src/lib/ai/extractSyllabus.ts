import { grokJson, imageMessageContent, GROK_VISION_MODEL } from "../grok";

const SYSTEM_PROMPT = `You are an expert academic syllabus analyzer for university engineering/science courses.
Given syllabus content (as text, or as an image of a syllabus page), extract a structured
module/unit breakdown. Only extract what is present or clearly implied in the source — never
invent topics, module names, or course outcomes that aren't there. Return ONLY valid JSON.`;

const SCHEMA_INSTRUCTIONS = `Return JSON in this exact shape:
{
  "subjectNameGuess": string | null,
  "subjectCodeGuess": string | null,
  "modules": [
    {
      "moduleNumber": number,
      "moduleName": string,
      "description": string,
      "topics": string[],
      "subtopics": string[],
      "learningObjectives": string[]
    }
  ],
  "courseOutcomesDetected": [ { "code": "CO1", "description": string } ]
}
If course outcomes are not present in the source, return an empty array for "courseOutcomesDetected".`;

export interface SyllabusExtractionResult {
  subjectNameGuess: string | null;
  subjectCodeGuess: string | null;
  modules: Array<{
    moduleNumber: number;
    moduleName: string;
    description: string;
    topics: string[];
    subtopics: string[];
    learningObjectives: string[];
  }>;
  courseOutcomesDetected: Array<{ code: string; description: string }>;
}

export async function extractSyllabusFromText(text: string): Promise<SyllabusExtractionResult> {
  return grokJson<SyllabusExtractionResult>([
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Syllabus content:\n"""\n${text.slice(0, 15000)}\n"""\n\n${SCHEMA_INSTRUCTIONS}`,
    },
  ]);
}

export async function extractSyllabusFromImage(
  base64Image: string,
  mimeType = "image/png"
): Promise<SyllabusExtractionResult> {
  return grokJson<SyllabusExtractionResult>(
    [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: imageMessageContent(
          `Extract structured module/unit data from this syllabus image.\n${SCHEMA_INSTRUCTIONS}`,
          base64Image,
          mimeType
        ),
      },
    ],
    { model: GROK_VISION_MODEL }
  );
}
