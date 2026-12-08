/**
 * Downloadable counsellor pathway plan PDF from selected Sameera top-cluster pathways.
 */

import type { SelectedPathwayPlan } from "@/lib/careerReport";

type StudentLike = {
  full_name?: string;
  student_ref?: string;
  grade?: string;
  school?: string;
  district?: string;
  cohort?: string;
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
  splitTextToSize: (text: string, size: number) => string[];
  save: (filename: string) => void;
  internal: { pageSize: { getWidth: () => number; getHeight: () => number } };
};

function safeName(value: string) {
  return value.replace(/[^\w.\- ]+/g, "").trim().replace(/\s+/g, "-") || "student";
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

export async function downloadPathwayPlanPdf({
  student,
  pathways,
  counsellorName,
  status,
  planExtras,
}: {
  student: StudentLike;
  pathways: SelectedPathwayPlan[];
  counsellorName?: string;
  status?: string;
  planExtras?: {
    duration_estimate?: string;
    cost_estimate?: string;
    cost_notes?: string;
    immediate_next_steps?: string;
    scholarships?: string;
  };
}) {
  if (typeof window === "undefined") {
    throw new Error("Pathway plan download is only available in the browser.");
  }

  const selected = [...pathways]
    .filter((row) => row.selected)
    .sort((a, b) => (a.preference || 99) - (b.preference || 99));

  if (!selected.length) {
    throw new Error("Select at least one pathway before downloading the plan.");
  }

  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" }) as unknown as JsPdfInstance;
  const pageWidth = 210;
  const contentWidth = pageWidth - 32;
  const name = student.full_name || "Student";

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 40, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("Career Pathway Plan", 16, 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Avenues · From assessment top clusters (Sameera-style report)", 16, 24);
  doc.text(`Status: ${status || "draft"} · Counsellor: ${counsellorName || "Career counsellor"}`, 16, 32);

  let y = 50;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(name, 16, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    [student.student_ref, student.grade, student.school, student.district || "East Khasi Hills"]
      .filter(Boolean)
      .join("  ·  "),
    16,
    y,
  );
  y += 10;

  y = sectionTitle(doc, `Selected pathways (${selected.length})`, y);
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("Ranked by counsellor preference. Each pathway includes entrance exams and sub-cluster roadmap from the report.", 16, y);
  y += 8;

  for (const pathway of selected) {
    y = ensureSpace(doc, y, 40);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(15, y - 4, contentWidth + 2, 8, 1.5, 1.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`Preference ${pathway.preference || "—"} · ${pathway.title}`, 18, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 118, 110);
    doc.text(`${pathway.score ?? "—"}% match`, pageWidth - 16, y, { align: "right" });
    y += 8;

    doc.setTextColor(71, 85, 105);
    doc.setFontSize(8.5);
    const summary = doc.splitTextToSize(pathway.summary || "", contentWidth);
    doc.text(summary, 16, y);
    y += summary.length * 4 + 2;

    if (pathway.preferenceNote) {
      const note = doc.splitTextToSize(`Preference note: ${pathway.preferenceNote}`, contentWidth);
      doc.text(note, 16, y);
      y += note.length * 4 + 2;
    }

    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("Required subjects", 16, y);
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    const subjects = doc.splitTextToSize(pathway.subjects || "—", contentWidth);
    doc.text(subjects, 16, y);
    y += subjects.length * 4 + 2;

    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("Entrance / selection examinations", 16, y);
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    for (const exam of pathway.entranceExamRows || []) {
      y = ensureSpace(doc, y, 6);
      doc.text(`${exam.level}: ${exam.exams}`, 16, y);
      y += 4;
    }
    if (!(pathway.entranceExamRows || []).length) {
      const exams = doc.splitTextToSize(pathway.entrance_exams || "—", contentWidth);
      doc.text(exams, 16, y);
      y += exams.length * 4;
    }
    y += 2;

    if ((pathway.roadmap || []).length) {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("Sub-cluster roadmap", 16, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      for (const row of pathway.roadmap || []) {
        y = ensureSpace(doc, y, 14);
        doc.setFont("helvetica", "bold");
        doc.text(row.subCluster, 16, y);
        y += 3.5;
        doc.setFont("helvetica", "normal");
        const line = doc.splitTextToSize(
          `HS: ${row.highSchool} · UG: ${row.undergraduate} · PG: ${row.postgraduate}`,
          contentWidth,
        );
        doc.text(line, 16, y);
        y += line.length * 3.5 + 2;
      }
    }

    if (pathway.counsellor_notes) {
      y = ensureSpace(doc, y, 10);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text("Counsellor notes", 16, y);
      y += 4;
      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      const notes = doc.splitTextToSize(pathway.counsellor_notes, contentWidth);
      doc.text(notes, 16, y);
      y += notes.length * 4 + 2;
    }

    y += 6;
  }

  if (
    planExtras?.duration_estimate ||
    planExtras?.cost_estimate ||
    planExtras?.scholarships ||
    planExtras?.immediate_next_steps
  ) {
    y = sectionTitle(doc, "Plan support notes", y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    if (planExtras.duration_estimate) {
      doc.text(`Duration: ${planExtras.duration_estimate}`, 16, y);
      y += 5;
    }
    if (planExtras.cost_estimate) {
      const cost = doc.splitTextToSize(`Estimated cost: ${planExtras.cost_estimate}`, contentWidth);
      doc.text(cost, 16, y);
      y += cost.length * 4 + 2;
    }
    if (planExtras.cost_notes) {
      const notes = doc.splitTextToSize(`Cost notes: ${planExtras.cost_notes}`, contentWidth);
      doc.text(notes, 16, y);
      y += notes.length * 4 + 2;
    }
    if (planExtras.scholarships) {
      const scholarships = doc.splitTextToSize(`Scholarships / support: ${planExtras.scholarships}`, contentWidth);
      doc.text(scholarships, 16, y);
      y += scholarships.length * 4 + 2;
    }
    if (planExtras.immediate_next_steps) {
      const steps = doc.splitTextToSize(`Next steps: ${planExtras.immediate_next_steps}`, contentWidth);
      doc.text(steps, 16, y);
      y += steps.length * 4 + 2;
    }
  }

  const filename = `Pathway-Plan-${safeName(name)}${student.student_ref ? `-${safeName(student.student_ref)}` : ""}.pdf`;
  doc.save(filename);
  return filename;
}
