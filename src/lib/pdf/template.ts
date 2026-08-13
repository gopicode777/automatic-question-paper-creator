import type { ExamState, GeneratedQuestion } from "../types";

function esc(s: string | number | null | undefined): string {
  if (s === null || s === undefined) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function groupBySectionAndOrGroup(exam: ExamState, questions: GeneratedQuestion[]) {
  return exam.sections
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((section) => {
      const items = exam.blueprint
        .filter((b) => b.sectionId === section.id)
        .slice()
        .sort((a, b) => a.order - b.order);

      const rows: Array<{ orGroup: string | null; items: typeof items }> = [];
      const seenGroups = new Set<string>();
      for (const item of items) {
        if (item.orGroup) {
          if (seenGroups.has(item.orGroup)) continue;
          seenGroups.add(item.orGroup);
          rows.push({ orGroup: item.orGroup, items: items.filter((i) => i.orGroup === item.orGroup) });
        } else {
          rows.push({ orGroup: null, items: [item] });
        }
      }
      return { section, rows };
    });
}

function questionTextFor(questions: GeneratedQuestion[], blueprintItemId: string): string {
  return questions.find((q) => q.blueprintItemId === blueprintItemId)?.text || "________";
}

function coCodeFor(exam: ExamState, coId: string | null): string {
  if (!coId) return "";
  return exam.cos.find((c) => c.id === coId)?.code.replace("CO", "") || "";
}

/** Renders Part A style tables: Q.No | Questions | CO | BTL, one row per question. */
function renderSimpleSectionTable(
  exam: ExamState,
  questions: GeneratedQuestion[],
  items: ExamState["blueprint"],
  showCo: boolean,
  showBtl: boolean
): string {
  const rows = items
    .map(
      (item) => `
      <tr>
        <td class="qno">${esc(item.questionNumber)}</td>
        <td class="qtext">${esc(questionTextFor(questions, item.id))}</td>
        ${showCo ? `<td class="center">${esc(coCodeFor(exam, item.coId))}</td>` : ""}
        ${showBtl ? `<td class="center">${esc(item.btl || "")}</td>` : ""}
      </tr>`
    )
    .join("");

  return `
    <table class="qtable">
      <thead>
        <tr>
          <th class="qno">Q.No.</th>
          <th>Questions</th>
          ${showCo ? '<th class="center">CO</th>' : ""}
          ${showBtl ? '<th class="center">BTL</th>' : ""}
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}

/** Renders Part B style tables: numbered rows with (a) OR (b), each optionally split into (i)/(ii). */
function renderLongAnswerSectionTable(
  exam: ExamState,
  questions: GeneratedQuestion[],
  grouped: Array<{ orGroup: string | null; items: ExamState["blueprint"] }>,
  showCo: boolean,
  showBtl: boolean
): string {
  const rowsHtml = grouped
    .map((group) => {
      if (!group.orGroup) {
        const item = group.items[0];
        return `
        <tr>
          <td class="qno">${esc(item.questionNumber)}</td>
          <td class="qtext">${esc(questionTextFor(questions, item.id))} <span class="marks">(${item.marks})</span></td>
          ${showCo ? `<td class="center">${esc(coCodeFor(exam, item.coId))}</td>` : ""}
          ${showBtl ? `<td class="center">${esc(item.btl || "")}</td>` : ""}
        </tr>`;
      }

      const branchA = group.items.filter((i) => i.questionNumber.includes("(a)"));
      const branchB = group.items.filter((i) => i.questionNumber.includes("(b)"));
      const qNumMatch = branchA[0]?.questionNumber.match(/^(\d+)/);
      const qNum = qNumMatch ? qNumMatch[1] : "";

      const renderBranch = (branch: typeof branchA, label: string) => {
        if (branch.length === 1) {
          const item = branch[0];
          return `
          <tr>
            <td class="qno">${label === "a" ? qNum : ""}</td>
            <td class="qtext">
              <div class="branch-label">(${label})</div>
              ${esc(questionTextFor(questions, item.id))} <span class="marks">(${item.marks})</span>
            </td>
            ${showCo ? `<td class="center">${esc(coCodeFor(exam, item.coId))}</td>` : ""}
            ${showBtl ? `<td class="center">${esc(item.btl || "")}</td>` : ""}
          </tr>`;
        }
        const subRows = branch
          .map(
            (item, idx) => `
            <div class="sub-row">
              <span class="sub-label">(${["i", "ii", "iii"][idx]})</span>
              ${esc(questionTextFor(questions, item.id))}
              <span class="marks">(${item.marks})</span>
            </div>`
          )
          .join("");
        return `
        <tr>
          <td class="qno">${label === "a" ? qNum : ""}</td>
          <td class="qtext">
            <div class="branch-label">(${label})</div>
            ${subRows}
          </td>
          ${showCo ? `<td class="center">${esc(coCodeFor(exam, branch[0].coId))}</td>` : ""}
          ${showBtl ? `<td class="center">${branch.map((b) => esc(b.btl || "")).join("<br/>")}</td>` : ""}
        </tr>`;
      };

      return `
        ${renderBranch(branchA, "a")}
        <tr class="or-row"><td colspan="${2 + (showCo ? 1 : 0) + (showBtl ? 1 : 0)}" class="center or-label">(or)</td></tr>
        ${renderBranch(branchB, "b")}
      `;
    })
    .join("");

  return `
    <table class="qtable">
      <thead>
        <tr>
          <th class="qno">Q.No.</th>
          <th>Questions</th>
          ${showCo ? '<th class="center">CO</th>' : ""}
          ${showBtl ? '<th class="center">BTL</th>' : ""}
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>`;
}

export function buildQuestionPaperHtml(exam: ExamState, questions: GeneratedQuestion[]): string {
  const d = exam.details;
  const layout = exam.referenceLayout;
  const showCo = true;
  const showBtl = exam.btlEnabled;

  const sectionsGrouped = groupBySectionAndOrGroup(exam, questions);

  const sectionsHtml = sectionsGrouped
    .map(({ section, rows }) => {
      const isLongAnswer = section.orEnabled || (section.splitPattern && section.splitPattern.length > 1);
      const items = exam.blueprint.filter((b) => b.sectionId === section.id);
      const totalMarks = items.reduce((s, i) => (i.questionNumber.includes("(b)") ? s : s + i.marks), 0);

      const table = isLongAnswer
        ? renderLongAnswerSectionTable(exam, questions, rows, showCo, showBtl)
        : renderSimpleSectionTable(exam, questions, items, showCo, showBtl);

      return `
        <div class="section-block">
          <div class="section-title">
            ${esc(section.name)} (${section.questionCount} x ${section.marksEach}${
        section.splitPattern ? "" : ""
      } = ${totalMarks} Marks)
          </div>
          ${table}
        </div>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body {
    font-family: "Times New Roman", Times, serif;
    color: #111;
    font-size: 12.5px;
    line-height: 1.45;
  }
  .reg-code-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 8px;
  }
  .reg-box, .code-box {
    border: 1px solid #111;
    padding: 4px 8px;
    font-size: 11px;
  }
  .reg-box .cells, .code-box .cells { display: inline-flex; gap: 2px; margin-left: 6px; }
  .reg-box .cell { border: 1px solid #111; width: 16px; height: 16px; display: inline-block; }
  .header { text-align: center; margin-bottom: 4px; }
  .college-name { font-weight: bold; font-size: 15px; letter-spacing: 0.3px; }
  .college-sub { font-size: 12px; margin-top: 2px; }
  .exam-line { font-size: 12.5px; margin-top: 6px; font-weight: 600; }
  .subject-line { font-size: 12.5px; margin-top: 2px; font-weight: bold; }
  .common-to { font-size: 11.5px; margin-top: 2px; }
  .regulation { font-size: 11.5px; margin-top: 2px; }
  .time-marks-row {
    display: flex; justify-content: space-between;
    margin-top: 10px; font-weight: bold; font-size: 12.5px;
  }
  .instruction { text-align: center; margin-top: 4px; font-weight: bold; font-size: 12px; }
  .section-block { margin-top: 14px; }
  .section-title { font-weight: bold; text-align: center; margin-bottom: 6px; font-size: 12.5px; }
  table.qtable { width: 100%; border-collapse: collapse; font-size: 12px; }
  table.qtable th, table.qtable td {
    border: 1px solid #111; padding: 5px 7px; vertical-align: top;
  }
  table.qtable th { text-align: left; background: #f2f2f2; font-weight: bold; }
  td.qno { width: 34px; text-align: center; }
  th.center, td.center { text-align: center; width: 40px; }
  td.qtext { text-align: left; }
  .marks { font-weight: bold; float: right; }
  .branch-label { font-weight: bold; display: inline; margin-right: 4px; }
  .sub-row { margin-top: 4px; }
  .sub-label { font-weight: bold; margin-right: 4px; }
  tr.or-row td.or-label { font-style: italic; font-weight: bold; background: #fafafa; padding: 3px; }
</style>
</head>
<body>
  <div class="reg-code-row">
    <div class="reg-box">
      Reg. No.
      <span class="cells">${Array(10).fill('<span class="cell"></span>').join("")}</span>
    </div>
    ${d.paperCode ? `<div class="code-box">Question Paper Code : ${esc(d.paperCode)}</div>` : "<div></div>"}
  </div>

  <div class="header">
    <div class="college-name">${esc(d.collegeName).toUpperCase()}</div>
    <div class="college-sub">${d.collegeStatus ? `(${esc(d.collegeStatus)})` : ""} ${esc(d.location)}</div>
    <div class="exam-line">
      ${esc(d.degree)}. DEGREE EXAMINATIONS ${esc(d.examMonth)} ${esc(d.examYear)}
    </div>
    <div class="college-sub">${esc(d.programme)}</div>
    <div class="college-sub">${esc(d.semester)}</div>
    <div class="subject-line">${esc(d.subjectCode)} &ndash; ${esc(d.subjectName).toUpperCase()}</div>
    ${d.commonTo ? `<div class="common-to">(Common to ${esc(d.commonTo)})</div>` : ""}
    ${d.regulation ? `<div class="regulation">(${esc(d.regulation)})</div>` : ""}
  </div>

  <div class="time-marks-row">
    <div>Time: ${esc(d.duration)}</div>
    <div>Max. Marks: ${esc(d.maxMarks)}</div>
  </div>
  <div class="instruction">Answer ALL Questions</div>

  ${sectionsHtml}
</body>
</html>`;
}
