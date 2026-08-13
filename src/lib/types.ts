// Domain types shared between the wizard UI, the API routes, and the PDF renderer.
// These mirror prisma/schema.prisma but are the "in-progress" shapes used before
// records are persisted (ids are optional / client-generated with uuid()).

export interface ExamDetails {
  collegeName: string;
  collegeStatus: "Autonomous" | "Affiliated" | "University" | "Other";
  location: string;
  department: string;

  examType:
    | "Internal Assessment"
    | "Model Examination"
    | "End Semester Examination"
    | "University Examination"
    | "Supplementary"
    | "Other";
  examMonth: string;
  examYear: string;
  regulation: string;

  degree: string;
  programme: string;
  semester: string;
  section: string;
  academicYear: string;

  subjectCode: string;
  subjectName: string;
  commonTo: string;

  duration: string; // e.g. "Three Hours"
  maxMarks: number;
  paperCode: string;
}

export interface ModuleItem {
  id: string;
  moduleNumber: number;
  moduleName: string;
  description: string;
  topics: string[];
  subtopics: string[];
  priority: number;
  expectedQuestionCount?: number;
  targetMarks?: number;
  targetPercent?: number;
}

export interface CourseOutcomeItem {
  id: string;
  code: string; // CO1, CO2, ...
  description: string;
  targetMarks?: number;
  targetPercent?: number;
}

export type MappingType = "primary" | "secondary";

export interface ModuleCoMapping {
  moduleId: string;
  coId: string;
  mappingType: MappingType;
}

export interface MarkTypeConfig {
  id: string;
  marks: number;
  numQuestions: number;
  splitPattern?: number[]; // e.g. [8, 8]
  allowOr: boolean;
  orPatternType?: "(a)/(b)" | "(i)/(ii)" | "full" | "custom";
}

export interface PaperSectionConfig {
  id: string;
  name: string; // Part A, Part B, ...
  order: number;
  questionCount: number;
  marksEach: number;
  questionType?: string;
  splitPattern?: number[];
  orEnabled: boolean;
  orPatternType?: string;
}

export type BTLLevel = "L1" | "L2" | "L3" | "L4" | "L5" | "L6";

export const BTL_LABELS: Record<BTLLevel, string> = {
  L1: "Remember",
  L2: "Understand",
  L3: "Apply",
  L4: "Analyze",
  L5: "Evaluate",
  L6: "Create",
};

export interface BlueprintItem {
  id: string;
  sectionId: string;
  questionNumber: string; // "1", "11(a)(i)"
  marks: number;
  moduleId: string | null;
  coId: string | null;
  topic?: string;
  btl?: BTLLevel;
  difficulty?: "Easy" | "Medium" | "Hard";
  orGroup?: string;
  order: number;
}

export interface GeneratedQuestion {
  id: string;
  blueprintItemId?: string;
  number: string;
  text: string;
  marks: number;
  moduleId: string | null;
  topic?: string;
  coId: string | null;
  btl?: BTLLevel;
  difficulty?: "Easy" | "Medium" | "Hard";
  questionType?: string;
  coReason?: string;
  btlReason?: string;
}

export interface ReferenceLayout {
  headerHierarchy: string[];
  hasRegNoBox: boolean;
  hasPaperCodeBox: boolean;
  sections: Array<{
    name: string;
    columns: string[]; // e.g. ["Q.No", "Questions", "CO", "BTL"]
    marksPattern: string;
  }>;
  hasCoColumn: boolean;
  hasBtlColumn: boolean;
  hasOrPattern: boolean;
  numberingStyle: string;
  typographyNotes: string;
  detectedChecklist: Record<string, boolean>;
}

export interface CoValidationResult {
  code: string;
  targetMarks: number;
  actualMarks: number;
  ok: boolean;
}

export interface ModuleValidationResult {
  moduleName: string;
  targetMarks: number;
  actualMarks: number;
  ok: boolean;
}

export interface BtlValidationResult {
  level: BTLLevel;
  targetPercent: number;
  actualPercent: number;
  ok: boolean;
}

export interface DuplicatePair {
  aId: string;
  bId: string;
  similarity: number; // 0-100
}

export interface ValidationSummary {
  co: CoValidationResult[];
  module: ModuleValidationResult[];
  btl: BtlValidationResult[];
  marksTotalExpected: number;
  marksTotalActual: number;
  marksOk: boolean;
  duplicates: DuplicatePair[];
  overallOk: boolean;
}

export interface ExamState {
  id: string;
  status: "draft" | "blueprinted" | "generated" | "validated" | "exported";
  details: ExamDetails;
  modules: ModuleItem[];
  cos: CourseOutcomeItem[];
  moduleCoMap: ModuleCoMapping[];
  coDistributionMode: "marks" | "percentage";
  markTypes: MarkTypeConfig[];
  sections: PaperSectionConfig[];
  btlEnabled: boolean;
  btlDistribution: Partial<Record<BTLLevel, number>>; // percentages
  difficultyDistribution: { easy: number; medium: number; hard: number };
  allowExtendedQuestions: boolean;
  reuseSelectedQuestions: boolean;
  referenceLayout: ReferenceLayout | null;
  blueprint: BlueprintItem[];
  questions: GeneratedQuestion[];
  validation: ValidationSummary | null;
}
