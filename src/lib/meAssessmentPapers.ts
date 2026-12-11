import { gradeBandFromGrade } from "@/lib/careerReport";
import { getQuestionsForLanguage } from "@/lib/questionBank";
import { downloadTableCsv, downloadTableExcel } from "@/lib/reportExports";

export const ASSESSMENT_CLASS_OPTIONS = [
  "Class IX",
  "Class X",
  "Class XI",
  "Class XII",
  "B.A 1st year",
  "B.Sc 2nd year",
] as const;

export function gradeBandLabel(band: string) {
  if (band === "class_9_10") return "Class IX–X pack";
  if (band === "class_11_12") return "Class XI–XII pack";
  return "College pack";
}

/** Question pack for a class. Currently shares the language bank; graded by band for future packs. */
export function getQuestionsForClass(grade: string, language = "English") {
  const band = gradeBandFromGrade(grade);
  const rows = getQuestionsForLanguage(language);
  return {
    grade,
    grade_band: band,
    pack_label: gradeBandLabel(band),
    language,
    questions: rows,
  };
}

function questionExportRows(grade: string, language: string) {
  const pack = getQuestionsForClass(grade, language);
  return pack.questions.map((q) => ({
    q_no: q.qNo,
    class: grade,
    grade_band: pack.pack_label,
    language: q.language || language,
    section: q.sectionLabel || q.section,
    dimension: q.dimension,
    title: q.title,
    prompt: q.prompt,
    option_a: q.optionA,
    option_b: q.optionB,
    option_c: q.optionC || "",
    option_d: q.optionD || "",
  }));
}

const PAPER_COLUMNS = [
  { key: "q_no", label: "Q No." },
  { key: "section", label: "Section" },
  { key: "dimension", label: "Dimension" },
  { key: "title", label: "Title" },
  { key: "prompt", label: "Question" },
  { key: "option_a", label: "Option A" },
  { key: "option_b", label: "Option B" },
  { key: "option_c", label: "Option C" },
  { key: "option_d", label: "Option D" },
];

export async function downloadAssessmentQuestionsByClass(params: {
  grade: string;
  language?: string;
  format: "pdf" | "excel" | "csv";
}) {
  const language = params.language || "English";
  const pack = getQuestionsForClass(params.grade, language);
  const rows = questionExportRows(params.grade, language);
  const fileBase = `avenues-questions-${params.grade}-${language}`.replace(/\s+/g, "-").toLowerCase();
  const meta: Array<[string, string]> = [
    ["Programme", "Avenues · Psychometric assessment"],
    ["Class", params.grade],
    ["Question pack", pack.pack_label],
    ["Language", language],
    ["Questions", String(rows.length)],
    ["Generated", new Date().toISOString().slice(0, 10)],
  ];

  if (params.format === "csv") {
    downloadTableCsv(fileBase, PAPER_COLUMNS, rows, meta);
    return pack;
  }
  if (params.format === "excel") {
    downloadTableExcel(fileBase, "Questions", PAPER_COLUMNS, rows, meta);
    return pack;
  }

  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const margin = 14;
  const usable = 182;
  let y = 16;

  const ensureSpace = (needed: number) => {
    if (y + needed > 280) {
      pdf.addPage();
      y = 16;
    }
  };

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text("AVENUES · Assessment question paper", margin, y);
  y += 7;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text(`${params.grade} · ${pack.pack_label} · ${language} · ${rows.length} questions`, margin, y);
  y += 5;
  pdf.text("Print & distribute for Paper submit. Collect answer sheets for M&E entry.", margin, y);
  y += 8;

  rows.forEach((row) => {
    const promptLines = pdf.splitTextToSize(`Q${row.q_no}. ${row.title ? `${row.title}: ` : ""}${row.prompt}`, usable);
    const options = [
      row.option_a && `A. ${row.option_a}`,
      row.option_b && `B. ${row.option_b}`,
      row.option_c && `C. ${row.option_c}`,
      row.option_d && `D. ${row.option_d}`,
    ].filter(Boolean) as string[];
    const optionLines = options.flatMap((o) => pdf.splitTextToSize(o, usable - 4));
    ensureSpace(promptLines.length * 4.2 + optionLines.length * 3.8 + 10);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text(promptLines, margin, y);
    y += promptLines.length * 4.2 + 1;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    optionLines.forEach((line) => {
      pdf.text(line, margin + 3, y);
      y += 3.8;
    });
    y += 4;
  });

  pdf.save(`${fileBase}.pdf`);
  return pack;
}
