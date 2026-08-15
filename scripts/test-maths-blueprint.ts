import { buildBlueprint, blueprintTotalMarks } from "../src/lib/blueprint";
import { validateMarks } from "../src/lib/validators";
import type { ExamState } from "../src/lib/types";

// Sample "Engineering Mathematics" syllabus — 5 modules, typical Indian
// university Maths-I pattern.
const modules = [
  {
    id: "m1",
    moduleNumber: 1,
    moduleName: "Differential Calculus",
    description: "Functions of single and several variables, limits, continuity, differentiability",
    topics: ["Limits and continuity", "Successive differentiation", "Partial derivatives", "Maxima and minima"],
    subtopics: [],
    priority: 1,
    targetMarks: 20,
  },
  {
    id: "m2",
    moduleNumber: 2,
    moduleName: "Integral Calculus",
    description: "Techniques of integration and applications",
    topics: ["Definite and improper integrals", "Multiple integrals", "Beta and Gamma functions"],
    subtopics: [],
    priority: 1,
    targetMarks: 20,
  },
  {
    id: "m3",
    moduleNumber: 3,
    moduleName: "Matrices and Linear Algebra",
    description: "Matrix algebra, eigenvalues, and vector spaces",
    topics: ["Rank of a matrix", "Eigenvalues and eigenvectors", "Cayley-Hamilton theorem", "Diagonalization"],
    subtopics: [],
    priority: 1,
    targetMarks: 20,
  },
  {
    id: "m4",
    moduleNumber: 4,
    moduleName: "Differential Equations",
    description: "Ordinary differential equations and applications",
    topics: ["First order ODEs", "Higher order linear ODEs", "Applications to engineering problems"],
    subtopics: [],
    priority: 1,
    targetMarks: 20,
  },
  {
    id: "m5",
    moduleNumber: 5,
    moduleName: "Vector Calculus",
    description: "Gradient, divergence, curl, and integral theorems",
    topics: ["Gradient, divergence, curl", "Line, surface, volume integrals", "Green's, Stokes', Divergence theorems"],
    subtopics: [],
    priority: 1,
    targetMarks: 20,
  },
];

const cos = [
  { id: "co1", code: "CO1", description: "Apply differential calculus to engineering problems", targetMarks: 20 },
  { id: "co2", code: "CO2", description: "Apply integral calculus to compute areas, volumes, and solve integrals", targetMarks: 20 },
  { id: "co3", code: "CO3", description: "Analyze matrices using eigenvalues/eigenvectors and linear transformations", targetMarks: 20 },
  { id: "co4", code: "CO4", description: "Solve ordinary differential equations arising in engineering", targetMarks: 20 },
  { id: "co5", code: "CO5", description: "Apply vector calculus theorems to physical/engineering problems", targetMarks: 20 },
];

const moduleCoMap = modules.map((m, i) => ({
  moduleId: m.id,
  coId: cos[i].id,
  mappingType: "primary" as const,
}));

const sections = [
  {
    id: "partA",
    name: "PART-A",
    order: 0,
    questionCount: 10,
    marksEach: 2,
    questionType: "Short Answer",
    orEnabled: false,
  },
  {
    id: "partB",
    name: "PART-B",
    order: 1,
    questionCount: 5,
    marksEach: 16,
    questionType: "Long Answer",
    splitPattern: [8, 8],
    orEnabled: true,
  },
];

const exam: ExamState = {
  id: "test-exam-maths",
  status: "draft",
  details: {
    collegeName: "SAMPLE COLLEGE OF ENGINEERING AND TECHNOLOGY",
    collegeStatus: "Autonomous",
    location: "Chennai",
    department: "Department of Mathematics",
    examType: "End Semester Examination",
    examMonth: "NOVEMBER/DECEMBER",
    examYear: "2026",
    regulation: "R-2025",
    degree: "B.E./B.Tech",
    programme: "Common to all branches",
    semester: "First Semester",
    section: "",
    academicYear: "2026-27",
    subjectCode: "MA25101",
    subjectName: "Engineering Mathematics I",
    commonTo: "All B.E./B.Tech branches",
    duration: "Three Hours",
    maxMarks: 100,
    paperCode: "M10101",
  },
  modules,
  cos,
  moduleCoMap,
  coDistributionMode: "marks",
  markTypes: [],
  sections,
  btlEnabled: true,
  btlDistribution: { L1: 10, L2: 30, L3: 30, L4: 20, L5: 10 },
  difficultyDistribution: { easy: 20, medium: 60, hard: 20 },
  allowExtendedQuestions: false,
  reuseSelectedQuestions: false,
  referenceLayout: null,
  blueprint: [],
  questions: [],
  validation: null,
};

console.log("=== SAMPLE MATHS SYLLABUS ===");
modules.forEach((m) => {
  console.log(`Module ${m.moduleNumber}: ${m.moduleName} (target ${m.targetMarks} marks)`);
  console.log(`  Topics: ${m.topics.join(", ")}`);
});

console.log("\n=== CO CONFIGURATION ===");
cos.forEach((c) => console.log(`${c.code}: ${c.description} (target ${c.targetMarks} marks)`));

console.log("\n=== BUILDING BLUEPRINT (deterministic, no AI) ===");
const blueprint = buildBlueprint(exam);
console.log(`Generated ${blueprint.length} blueprint slots.\n`);

console.log("Q.No\tMarks\tModule\t\t\t\tCO\tBTL\tDifficulty\tOrGroup");
blueprint.forEach((b) => {
  const mod = modules.find((m) => m.id === b.moduleId);
  const co = cos.find((c) => c.id === b.coId);
  console.log(
    `${b.questionNumber}\t${b.marks}\t${(mod?.moduleName || "-").padEnd(28)}\t${co?.code || "-"}\t${b.btl || "-"}\t${b.difficulty}\t${b.orGroup || ""}`
  );
});

console.log(`\nBlueprint total (OR alternatives not double-counted): ${blueprintTotalMarks(blueprint)} / ${exam.details.maxMarks}`);

// CO distribution check (using blueprint marks directly, since no questions generated yet)
console.log("\n=== CO DISTRIBUTION CHECK (from blueprint) ===");
cos.forEach((co) => {
  const isAltB = (num: string) => /\(b\)/.test(num);
  const actual = blueprint
    .filter((b) => b.coId === co.id && !isAltB(b.questionNumber))
    .reduce((s, b) => s + b.marks, 0);
  const ok = Math.abs(actual - (co.targetMarks || 0)) <= 2;
  console.log(`${co.code}: target ${co.targetMarks}, actual ${actual} ${ok ? "✓" : "⚠"}`);
});

// Module distribution check
console.log("\n=== MODULE DISTRIBUTION CHECK (from blueprint) ===");
modules.forEach((mod) => {
  const isAltB = (num: string) => /\(b\)/.test(num);
  const actual = blueprint
    .filter((b) => b.moduleId === mod.id && !isAltB(b.questionNumber))
    .reduce((s, b) => s + b.marks, 0);
  const ok = Math.abs(actual - (mod.targetMarks || 0)) <= 2;
  console.log(`${mod.moduleName}: target ${mod.targetMarks}, actual ${actual} ${ok ? "✓" : "⚠"}`);
});

// Marks validator (using blueprint as stand-in "questions" shape for the check)
const fakeQuestions = blueprint.map((b) => ({
  id: b.id,
  number: b.questionNumber,
  text: "[placeholder — would be AI-generated]",
  marks: b.marks,
  moduleId: b.moduleId,
  coId: b.coId,
  btl: b.btl,
  difficulty: b.difficulty,
}));
const marksResult = validateMarks(exam, fakeQuestions as any);
console.log("\n=== MARKS VALIDATOR ===");
console.log(marksResult);
