import { grokJson, imageMessageContent, GROK_VISION_MODEL } from "../grok";
import type { ReferenceLayout } from "../types";

const SYSTEM_PROMPT = `You are a document-layout analysis engine for university examination papers.
You are given a photo or scan of a real question paper. Your job is to reverse-engineer its
VISUAL FORMAT ONLY — header structure, table structure, numbering style, and column layout.

Do NOT transcribe or return the actual question text/content from the paper. You are extracting
layout/structure metadata, not content, because the generated paper must use fresh questions.
Return ONLY valid JSON.`;

const SCHEMA_INSTRUCTIONS = `Return JSON in this exact shape:
{
  "headerHierarchy": string[],          // e.g. ["Reg No box", "Question Paper Code box", "Institution name", "Autonomous status", "Location", "Degree/Programme line", "Exam month/year", "Department", "Subject code - Subject name", "Common To line", "Regulation", "Time / Max Marks row", "Answer ALL Questions instruction"]
  "hasRegNoBox": boolean,
  "hasPaperCodeBox": boolean,
  "sections": [
    { "name": "PART-A", "columns": ["Q.No","Questions","CO","BTL"], "marksPattern": "10 x 2 = 20 Marks" },
    { "name": "PART-B", "columns": ["Q.No","Questions","CO","BTL"], "marksPattern": "5 x 16 = 80 Marks, each with (a) OR (b), split 8+8" }
  ],
  "hasCoColumn": boolean,
  "hasBtlColumn": boolean,
  "hasOrPattern": boolean,
  "numberingStyle": string,             // e.g. "Part A: 1-10 plain numbers. Part B: 11-15 with (a)/(b) OR and (i)/(ii) sub-parts, marks in parentheses right-aligned"
  "typographyNotes": string,            // font/alignment/spacing impressions
  "detectedChecklist": {
    "institutionHeader": boolean,
    "examTitle": boolean,
    "subjectDetails": boolean,
    "timeMaxMarks": boolean,
    "partA": boolean,
    "partB": boolean,
    "coColumn": boolean,
    "btlColumn": boolean,
    "orPattern": boolean,
    "tableLayout": boolean
  }
}`;

export async function analyzeReferenceImage(
  base64Image: string,
  mimeType = "image/png"
): Promise<ReferenceLayout> {
  return grokJson<ReferenceLayout>(
    [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: imageMessageContent(
          `Analyze the FORMAT of this reference question paper image.\n${SCHEMA_INSTRUCTIONS}`,
          base64Image,
          mimeType
        ),
      },
    ],
    { model: GROK_VISION_MODEL }
  );
}

/** Merge multiple page analyses (e.g. page 1 header + page 2 Part B continuation) into one layout. */
export function mergeReferenceLayouts(layouts: ReferenceLayout[]): ReferenceLayout {
  if (layouts.length === 1) return layouts[0];
  const merged: ReferenceLayout = {
    headerHierarchy: [],
    hasRegNoBox: false,
    hasPaperCodeBox: false,
    sections: [],
    hasCoColumn: false,
    hasBtlColumn: false,
    hasOrPattern: false,
    numberingStyle: "",
    typographyNotes: "",
    detectedChecklist: {},
  };
  for (const l of layouts) {
    merged.headerHierarchy.push(...l.headerHierarchy);
    merged.sections.push(...l.sections);
    merged.hasRegNoBox = merged.hasRegNoBox || l.hasRegNoBox;
    merged.hasPaperCodeBox = merged.hasPaperCodeBox || l.hasPaperCodeBox;
    merged.hasCoColumn = merged.hasCoColumn || l.hasCoColumn;
    merged.hasBtlColumn = merged.hasBtlColumn || l.hasBtlColumn;
    merged.hasOrPattern = merged.hasOrPattern || l.hasOrPattern;
    merged.numberingStyle = merged.numberingStyle || l.numberingStyle;
    merged.typographyNotes = merged.typographyNotes || l.typographyNotes;
    merged.detectedChecklist = { ...merged.detectedChecklist, ...l.detectedChecklist };
  }
  return merged;
}
