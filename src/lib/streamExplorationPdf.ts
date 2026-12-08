/**
 * Downloadable Class 9–10 stream & subject exploration PDF from the assessment report.
 */

import type { SelectedStreamOption, SelectedSubjectOption } from "@/lib/careerReport";

type StudentLike = {
  full_name?: string;
  student_ref?: string;
  grade?: string;
  school?: string;
  district?: string;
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

export async function downloadStreamExplorationPdf({
  student,
  streams,
  subjects,
  counsellorName,
  status,
  nextSteps,
}: {
  student: StudentLike;
  streams: SelectedStreamOption[];
  subjects: SelectedSubjectOption[];
  counsellorName?: string;
  status?: string;
  nextSteps?: string;
}) {
  if (typeof window === "undefined") {
    throw new Error("Stream exploration download is only available in the browser.");
  }

  const selectedStreams = [...streams]
    .filter((row) => row.selected)
    .sort((a, b) => (a.preference || 99) - (b.preference || 99));
  const selectedSubjects = [...subjects].filter((row) => row.selected).sort((a, b) => b.score - a.score);

  if (!selectedStreams.length && !selectedSubjects.length) {
    throw new Error("Select at least one stream or subject before downloading.");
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
  doc.text("Stream & Subject Exploration", 16, 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Avenues · From assessment report (Class 9–10 mapping)", 16, 24);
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
  y += 8;
  doc.setFontSize(8);
  doc.text("Exploratory guidance only — not a final Class 11 stream determination.", 16, y);
  y += 10;

  y = sectionTitle(doc, `Streams to explore (${selectedStreams.length})`, y);
  for (const stream of selectedStreams) {
    y = ensureSpace(doc, y, 28);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`Preference ${stream.preference || "—"} · ${stream.title}`, 16, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 118, 110);
    doc.text(stream.statusLabel, 16, y);
    y += 5;
    doc.setTextColor(71, 85, 105);
    doc.text(`Subjects: ${stream.subjects.join(" · ")}`, 16, y);
    y += 5;
    if (stream.careers) {
      const careers = doc.splitTextToSize(stream.careers, contentWidth);
      doc.text(careers, 16, y);
      y += careers.length * 4 + 1;
    }
    if (stream.preferenceNote) {
      const note = doc.splitTextToSize(`Preference note: ${stream.preferenceNote}`, contentWidth);
      doc.text(note, 16, y);
      y += note.length * 4 + 1;
    }
    if (stream.counsellor_notes) {
      const notes = doc.splitTextToSize(`Counsellor notes: ${stream.counsellor_notes}`, contentWidth);
      doc.text(notes, 16, y);
      y += notes.length * 4 + 1;
    }
    y += 4;
  }

  y = sectionTitle(doc, `Subjects to explore (${selectedSubjects.length})`, y);
  for (const row of selectedSubjects) {
    y = ensureSpace(doc, y, 10);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(`${row.subject} (${row.score}%)`, 16, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(row.group, pageWidth - 16, y, { align: "right" });
    y += 4;
    if (row.note) {
      doc.setTextColor(71, 85, 105);
      doc.setFontSize(8);
      const note = doc.splitTextToSize(row.note, contentWidth);
      doc.text(note, 16, y);
      y += note.length * 3.5 + 1;
    }
    y += 2;
  }

  if (nextSteps) {
    y = sectionTitle(doc, "Immediate next steps", y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const lines = doc.splitTextToSize(nextSteps, contentWidth);
    doc.text(lines, 16, y);
  }

  const filename = `Stream-Exploration-${safeName(name)}.pdf`;
  doc.save(filename);
  return filename;
}
