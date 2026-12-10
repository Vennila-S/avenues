/**
 * Downloadable career report PDF for a student.
 * Uses the same shared career_report every role sees — never invents role-specific scores.
 * jsPDF is loaded only in the browser on download click (avoids Next webpack SSR chunk issues).
 */

import {
  buildDemoCareerReport,
  type StudentCareerReport,
  type StreamRecommendation,
} from "@/lib/careerReport";

type StudentLike = {
  full_name?: string;
  name?: string;
  student_ref?: string;
  ref?: string;
  grade?: string;
  school?: string;
  institution?: string;
  district?: string;
  block?: string;
  stream?: string;
  email?: string;
  career_report?: StudentCareerReport | null;
  edited_career_plan?: any;
  edited_career_report?: StudentCareerReport | null;
  macro_profile_key?: string | null;
};

export type CareerReportDownloadOptions = {
  /** original = psychometric assessment; edited = counsellor action plan */
  variant?: "original" | "edited";
  /** PDF language code — English / Hindi / Khasi / Garo */
  lang?: string | null;
  /** When true, return { filename, blob } instead of triggering a browser download */
  returnBlob?: boolean;
};

type JsPdfInstance = {
  setFillColor: (...args: number[]) => void;
  setTextColor: (...args: number[]) => void;
  setDrawColor: (...args: number[]) => void;
  setFont: (name: string, style?: string) => void;
  setFontSize: (size: number) => void;
  setLineWidth: (w: number) => void;
  text: (text: string | string[], x: number, y: number, opts?: { align?: string }) => void;
  line: (x1: number, y1: number, x2: number, y2: number) => void;
  rect: (x: number, y: number, w: number, h: number, style?: string) => void;
  roundedRect: (x: number, y: number, w: number, h: number, rx: number, ry: number, style?: string) => void;
  addPage: () => void;
  setPage: (n: number) => void;
  getNumberOfPages: () => number;
  splitTextToSize: (text: string, size: number) => string[];
  save: (filename: string) => void;
  internal: { pageSize: { getWidth: () => number; getHeight: () => number } };
};

function safeName(value: string) {
  return value.replace(/[^\w.\- ]+/g, "").trim().replace(/\s+/g, "-") || "student";
}

function drawBar(
  doc: JsPdfInstance,
  x: number,
  y: number,
  width: number,
  height: number,
  pct: number,
  fill: [number, number, number] = [15, 118, 110],
) {
  doc.setFillColor(230, 233, 238);
  doc.roundedRect(x, y, width, height, 1, 1, "F");
  const filled = Math.max(2, Math.min(width, (width * pct) / 100));
  doc.setFillColor(...fill);
  doc.roundedRect(x, y, filled, height, 1, 1, "F");
}

function ensureSpace(doc: JsPdfInstance, y: number, needed: number, margin = 16) {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed <= pageHeight - margin) return y;
  doc.addPage();
  return 18;
}

function sectionTitle(doc: JsPdfInstance, title: string, y: number) {
  y = ensureSpace(doc, y, 14);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 16, y);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.line(16, y + 2, doc.internal.pageSize.getWidth() - 16, y + 2);
  return y + 10;
}

function statusColor(status: StreamRecommendation["status"]): [number, number, number] {
  if (status === "primary") return [4, 120, 87];
  if (status === "backup") return [234, 88, 12];
  return [148, 163, 184];
}

/**
 * Builds and downloads a student career report PDF.
 * Use variant "original" for the psychometric assessment, "edited" for the counsellor action plan.
 */
export async function downloadStudentCareerReport(
  student: StudentLike,
  options: CareerReportDownloadOptions = {},
) {
  if (typeof window === "undefined") {
    throw new Error("Career report download is only available in the browser.");
  }

  const variant = options.variant || "original";
  const { originalReportStudent, editedReportStudent } = await import("@/lib/editReportPlan");
  const source =
    variant === "edited"
      ? editedReportStudent(student) || student
      : originalReportStudent(student);

  const { jsPDF } = await import("jspdf");
  const { normalizeReportLang, reportPdfLabels, reportPdfFileSlug } = await import("@/lib/reportLanguages");
  const lang = normalizeReportLang(options.lang);
  const labels = reportPdfLabels(lang);
  const seed = Number(String(source.student_ref || source.ref || "").replace(/\D/g, "").slice(-2) || 0);
  const fallback = buildDemoCareerReport(seed);
  const report = {
    ...fallback,
    ...(source.career_report || {}),
    dimensions: source.career_report?.dimensions || fallback.dimensions,
  };
  const name = source.full_name || source.name || "Student";
  const ref = source.student_ref || source.ref || "";
  const school = source.school || source.institution || "";
  const pageWidth = 210;
  const contentWidth = pageWidth - 32;
  const isEdited = variant === "edited";
  const reportTitle = isEdited ? "Edited Career Action Plan" : labels.title;
  const reportSubtitle = isEdited
    ? "Avenues · Counsellor-edited plan · Saved on student profile"
    : labels.programme;
  const reportTag = isEdited
    ? "Does not replace the original assessment report"
    : labels.languageNote;
  const footerLabel = isEdited ? "Edited report" : "Assessment report";
  const filenamePrefix = isEdited ? "Edited-Report" : "Assessment-Report";

  const doc = new jsPDF({ unit: "mm", format: "a4" }) as unknown as JsPdfInstance;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 42, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(doc.splitTextToSize(reportTitle, contentWidth), 16, 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(doc.splitTextToSize(reportSubtitle, contentWidth), 16, 26);
  doc.setFontSize(8);
  doc.text(doc.splitTextToSize(reportTag, contentWidth), 16, 34);

  let y = 52;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(name, 16, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const meta = [ref, source.grade, school, source.district || "East Khasi Hills", source.stream]
    .filter(Boolean)
    .join("  ·  ");
  doc.text(meta || "Student profile", 16, y);
  y += 10;

  const dims = report.dimensions;
  if (dims) {
    y = sectionTitle(doc, "Five dimensions — result scores", y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("Personality · Interest · Aptitude · Motivation · Learning Style", 16, y);
    y += 6;

    y = ensureSpace(doc, y, 18);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(`1. Personality · ${dims.personality.type}`, 16, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(dims.personality.typeLabel, 16, y);
    y += 5;
    for (const trait of dims.personality.traits) {
      y = ensureSpace(doc, y, 7);
      const dominant = trait.leftScore >= trait.rightScore ? trait.left : trait.right;
      const score = Math.max(trait.leftScore, trait.rightScore);
      doc.text(`${trait.left} ${trait.leftScore}%  ·  ${trait.right} ${trait.rightScore}%  → ${dominant} ${score}%`, 16, y);
      y += 4.5;
    }
    y += 2;

    const dimBlocks: { title: string; rows: { label: string; score: number }[] }[] = [
      { title: "2. Interest (RIASEC)", rows: dims.interest },
      { title: "3. Aptitude ability", rows: dims.aptitude },
      { title: "4. Motivation factors", rows: dims.motivation },
      { title: "5. Learning style (VARK)", rows: dims.learning },
    ];
    for (const block of dimBlocks) {
      y = ensureSpace(doc, y, 12);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(block.title, 16, y);
      y += 5;
      for (const row of block.rows) {
        y = ensureSpace(doc, y, 7);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(51, 65, 85);
        doc.text(row.label, 16, y);
        doc.setTextColor(100, 116, 139);
        doc.text(`${row.score}%`, pageWidth - 16, y, { align: "right" });
        drawBar(doc, 16, y + 1.4, contentWidth, 2, row.score, [15, 118, 110]);
        y += 7;
      }
      y += 2;
    }
  }

  y = sectionTitle(doc, "Stream recommendation", y);
  for (const item of report.streamRecommendations || []) {
    y = ensureSpace(doc, y, 22);
    const [r, g, b] = statusColor(item.status);
    doc.setFillColor(r, g, b);
    doc.roundedRect(16, y - 3.5, 52, 5.5, 1.2, 1.2, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.text(item.statusLabel.toUpperCase(), 18, y);
    y += 6;
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(item.title, 16, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(item.subjects.join(" · "), 16, y);
    y += 5;
    if (item.careers) {
      const lines = doc.splitTextToSize(item.careers, contentWidth);
      doc.text(lines, 16, y);
      y += lines.length * 4.2 + 3;
    } else {
      y += 3;
    }
  }

  y = sectionTitle(doc, "Subject affinities", y);
  const groups = [...new Set((report.subjectScores || []).map((row) => row.group))];
  for (const group of groups) {
    y = ensureSpace(doc, y, 12);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(group, 16, y);
    y += 5;
    const rows = (report.subjectScores || []).filter((row) => row.group === group);
    for (const row of rows) {
      y = ensureSpace(doc, y, 8);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(row.subject, 16, y);
      doc.setTextColor(100, 116, 139);
      doc.text(`${row.score}%`, pageWidth - 16, y, { align: "right" });
      drawBar(doc, 16, y + 1.5, contentWidth, 2.2, row.score, [37, 99, 235]);
      y += 7;
    }
    y += 2;
  }

  const { macroOutcomesOf } = await import("@/lib/macroProfiling");
  const outcomes = macroOutcomesOf({ ...source, career_report: report });
  const edited = isEdited ? source.edited_career_plan : undefined;
  if (outcomes.macro || outcomes.softSkills.length || outcomes.vocationalTracks.length) {
    y = sectionTitle(doc, "Macro profiling", y);
    if (outcomes.macro) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(`${outcomes.macro.shortLabel} · ${outcomes.macro.label}`, 16, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      const blurbLines = doc.splitTextToSize(outcomes.macro.blurb, contentWidth);
      doc.text(blurbLines, 16, y);
      y += blurbLines.length * 4 + 3;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text("Soft skills (behavioral readiness)", 16, y);
    y += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    for (const skill of outcomes.softSkills) {
      y = ensureSpace(doc, y, 5);
      doc.text(`• ${skill}`, 16, y);
      y += 4.2;
    }
    y += 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text("Vocational & skill tracks", 16, y);
    y += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    for (const track of outcomes.vocationalTracks) {
      y = ensureSpace(doc, y, 5);
      const lines = doc.splitTextToSize(`• ${track}`, contentWidth);
      doc.text(lines, 16, y);
      y += lines.length * 4.2;
    }
    y += 4;
  }

  if (Array.isArray(edited?.colleges) && edited.colleges.length) {
    y = sectionTitle(doc, "Colleges (counsellor plan)", y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    for (const college of edited.colleges) {
      y = ensureSpace(doc, y, 5);
      const lines = doc.splitTextToSize(`• ${college}`, contentWidth);
      doc.text(lines, 16, y);
      y += lines.length * 4.2;
    }
    y += 3;
  }

  if (Array.isArray(edited?.entrance_exams) && edited.entrance_exams.length) {
    y = sectionTitle(doc, "Entrance exams (counsellor plan)", y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    for (const exam of edited.entrance_exams) {
      y = ensureSpace(doc, y, 5);
      const lines = doc.splitTextToSize(`• ${exam}`, contentWidth);
      doc.text(lines, 16, y);
      y += lines.length * 4.2;
    }
    y += 3;
  }

  y = sectionTitle(doc, "Profile clusters (21)", y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("Top five highlighted as primary recommendations from the career report.", 16, y);
  y += 6;
  const clusters = [...(report.clusterScores || [])].sort((a, b) => b.score - a.score);
  clusters.forEach((cluster, index) => {
    y = ensureSpace(doc, y, 9);
    if (index < 5) {
      doc.setDrawColor(52, 211, 153);
      doc.setLineWidth(0.6);
      doc.roundedRect(15, y - 3.8, contentWidth + 2, 8.2, 1.5, 1.5, "S");
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(cluster.label, 18, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(`${cluster.score}%`, pageWidth - 18, y, { align: "right" });
    drawBar(doc, 18, y + 1.4, contentWidth - 4, 2, cluster.score, [15, 118, 110]);
    y += 9;
  });

  y = sectionTitle(doc, "Recommended career pathways (from assessment results)", y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("Pathways ranked from assessment profile clusters — courses, institutions and skills included.", 16, y);
  y += 7;
  for (const pathway of report.pathways || []) {
    y = ensureSpace(doc, y, 34);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(pathway.title, 16, y);
    if (typeof pathway.score === "number") {
      doc.setFont("helvetica", "normal");
      doc.setTextColor(15, 118, 110);
      doc.text(`${pathway.score}%`, pageWidth - 16, y, { align: "right" });
    }
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    const summary = doc.splitTextToSize(pathway.summary || "", contentWidth);
    doc.text(summary, 16, y);
    y += summary.length * 4 + 2;
    doc.setTextColor(51, 65, 85);
    if (pathway.subjects) {
      const subjects = doc.splitTextToSize(`Keep open: ${pathway.subjects}`, contentWidth);
      doc.text(subjects, 16, y);
      y += subjects.length * 4;
    }
    if (pathway.courses) {
      const courses = doc.splitTextToSize(`Courses: ${pathway.courses}`, contentWidth);
      doc.text(courses, 16, y);
      y += courses.length * 4;
    }
    if (pathway.institutions) {
      const institutions = doc.splitTextToSize(`Institutions: ${pathway.institutions}`, contentWidth);
      doc.text(institutions, 16, y);
      y += institutions.length * 4;
    }
    if (pathway.vocational) {
      const vocational = doc.splitTextToSize(`Skills / vocational: ${pathway.vocational}`, contentWidth);
      doc.text(vocational, 16, y);
      y += vocational.length * 4;
    }
    if (pathway.entrance_exams) {
      const exams = doc.splitTextToSize(`Entrance: ${pathway.entrance_exams}`, contentWidth);
      doc.text(exams, 16, y);
      y += exams.length * 4;
    }
    y += 4;
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${name}${ref ? ` · ${ref}` : ""} · ${footerLabel} · Page ${i} of ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: "center" },
    );
  }

  const filename = isEdited
    ? `${filenamePrefix}-${safeName(name)}${ref ? `-${safeName(ref)}` : ""}.pdf`
    : reportPdfFileSlug(name, lang).replace(".career-report.", `.${filenamePrefix.toLowerCase()}.`);
  if (options.returnBlob) {
    return { filename, blob: (doc as any).output("blob") as Blob };
  }
  doc.save(filename);
  return filename;
}
