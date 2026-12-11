/**
 * Shared counsellor report export helpers — filters, table formats, and PDF ZIP packs.
 */

import { hasEditedCareerReport } from "@/lib/editReportPlan";
import {
  downloadTableCsv,
  downloadTableExcel,
  downloadTablePdf,
  type ExportColumn,
} from "@/lib/reportExports";
import { cohortLabel, labelFor } from "@/lib/counsellor";

async function careerReportPdf() {
  return import("@/lib/careerReportPdf");
}

async function groupSessionPdf() {
  return import("@/lib/groupSessionPdf");
}

async function studentAssessmentEngine() {
  return import("@/lib/studentAssessmentEngine");
}

export type ExportFormat = "pdf" | "excel" | "csv";

export type ReportGeoFilters = {
  q?: string;
  district?: string;
  block?: string;
  institution?: string;
  cohort?: string;
  grade?: string;
  /** Single student filter from the student list dropdown */
  studentRef?: string;
  selectedRefs?: string[];
};

export type FilterOptions = {
  districts: string[];
  blocks: string[];
  institutions: string[];
  grades: string[];
  districtBlocks: Record<string, string[]>;
  institutionMeta: Record<string, { district?: string; block?: string }>;
};

const BULK_PDF_WARN_THRESHOLD = 100;

function triggerDownload(blob: Blob, filename: string) {
  if (typeof window === "undefined") return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function safeSlug(value: string) {
  return String(value || "report")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase()
    .slice(0, 64);
}

function csvCell(value: unknown) {
  const text = value == null ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function buildFilterOptions(students: any[]): FilterOptions {
  const districts = new Set<string>();
  const blocks = new Set<string>();
  const institutions = new Set<string>();
  const grades = new Set<string>();
  const districtBlocks: Record<string, string[]> = {};
  const institutionMeta: Record<string, { district?: string; block?: string }> = {};

  students.forEach((student) => {
    if (student.district) {
      districts.add(student.district);
      if (student.block) {
        const list = districtBlocks[student.district] || (districtBlocks[student.district] = []);
        if (!list.includes(student.block)) list.push(student.block);
      }
    }
    if (student.block) blocks.add(student.block);
    if (student.school) {
      institutions.add(student.school);
      institutionMeta[student.school] = {
        district: student.district,
        block: student.block,
      };
    }
    if (student.grade) grades.add(student.grade);
  });

  Object.values(districtBlocks).forEach((list) => list.sort());

  return {
    districts: [...districts].sort(),
    blocks: [...blocks].sort(),
    institutions: [...institutions].sort(),
    grades: [...grades].sort(),
    districtBlocks,
    institutionMeta,
  };
}

export function filterStudentsByGeo(students: any[], filters: ReportGeoFilters = {}) {
  const q = (filters.q || "").trim().toLowerCase();
  return students.filter((student) => {
    if (filters.selectedRefs?.length && !filters.selectedRefs.includes(student.student_ref)) return false;
    if (filters.studentRef && student.student_ref !== filters.studentRef) return false;
    if (filters.district && student.district !== filters.district) return false;
    if (filters.block && student.block !== filters.block) return false;
    if (filters.institution && student.school !== filters.institution) return false;
    if (filters.cohort && student.cohort !== filters.cohort) return false;
    if (filters.grade && student.grade !== filters.grade) return false;
    if (q) {
      const hay = `${student.full_name || ""} ${student.student_ref || ""} ${student.school || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function filtersSummary(filters: ReportGeoFilters = {}) {
  const parts: string[] = [];
  if (filters.q?.trim()) parts.push(`Search: ${filters.q.trim()}`);
  if (filters.district) parts.push(`District: ${filters.district}`);
  if (filters.block) parts.push(`Block: ${filters.block}`);
  if (filters.institution) parts.push(`Institution: ${filters.institution}`);
  if (filters.cohort) parts.push(`Class band: ${cohortLabel(filters.cohort)}`);
  if (filters.grade) parts.push(`Class: ${filters.grade}`);
  if (filters.studentRef) parts.push(`Student: ${filters.studentRef}`);
  if (filters.selectedRefs?.length) parts.push(`Selected: ${filters.selectedRefs.length}`);
  return parts.length ? parts.join(" · ") : "All records in counsellor scope";
}

export async function downloadTableInFormat(
  format: ExportFormat,
  fileBaseName: string,
  title: string,
  columns: ExportColumn[],
  rows: Record<string, unknown>[],
  meta: Array<[string, string]> = [],
) {
  if (format === "csv") {
    downloadTableCsv(fileBaseName, columns, rows, meta);
    return;
  }
  if (format === "excel") {
    downloadTableExcel(fileBaseName, title.slice(0, 28), columns, rows, meta);
    return;
  }
  await downloadTablePdf(fileBaseName, title, filtersSummaryFromMeta(meta), columns, rows, meta);
}

function filtersSummaryFromMeta(meta: Array<[string, string]>) {
  return meta.find(([k]) => k === "Applied filters")?.[1] || "Counsellor export";
}

export async function downloadPdfZip(
  files: Array<{ filename: string; blob: Blob }>,
  zipBaseName: string,
  indexRows: Array<Record<string, unknown>> = [],
) {
  if (!files.length) throw new Error("No PDF files to package.");
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const used = new Set<string>();
  files.forEach((file, idx) => {
    let name = file.filename || `report-${idx + 1}.pdf`;
    if (used.has(name)) name = `${idx + 1}-${name}`;
    used.add(name);
    zip.file(name, file.blob);
  });

  if (indexRows.length) {
    const headers = Object.keys(indexRows[0]);
    const lines = [
      headers.join(","),
      ...indexRows.map((row) => headers.map((h) => csvCell(row[h])).join(",")),
    ];
    zip.file("index.csv", `\ufeff${lines.join("\r\n")}`);
  }

  const blob = await zip.generateAsync({ type: "blob" });
  triggerDownload(blob, `${safeSlug(zipBaseName)}.zip`);
  return `${safeSlug(zipBaseName)}.zip`;
}

export function shouldWarnBulkPdf(count: number) {
  return count > BULK_PDF_WARN_THRESHOLD;
}

function baseMeta(reportName: string, filters: ReportGeoFilters, count: number): Array<[string, string]> {
  return [
    ["Report", reportName],
    ["Applied filters", filtersSummary(filters)],
    ["Records", String(count)],
    ["Generated", new Date().toLocaleString("en-IN", { hour12: false })],
    ["Confidentiality", "No raw counselling notes or safeguarding detail included."],
  ];
}

const ASSESSMENT_COLUMNS: ExportColumn[] = [
  { key: "ref", label: "Student reference" },
  { key: "name", label: "Student name" },
  { key: "institution", label: "Institution" },
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "grade", label: "Class / year" },
  { key: "cohort", label: "Cohort" },
  { key: "assessment", label: "Assessment status" },
  { key: "completed_on", label: "Completed on" },
  { key: "reviewed", label: "Reviewed" },
  { key: "report_viewed", label: "Report viewed" },
];

export function assessmentCompletionRows(students: any[]) {
  return students.map((student) => ({
    ref: student.student_ref || "",
    name: student.full_name || "",
    institution: student.school || "",
    district: student.district || "",
    block: student.block || "",
    grade: student.grade || "",
    cohort: cohortLabel(student.cohort) || student.cohort || "",
    assessment: labelFor(student.assessment_status),
    completed_on: student.assessment_completed_on || student.last_activity || "",
    reviewed: student.assessment_status === "reviewed" ? "Yes" : "No",
    report_viewed: student.report_viewed ? "Yes" : "No",
  }));
}

export async function exportAssessmentCompletionPack({
  students,
  filters,
  format,
}: {
  students: any[];
  filters: ReportGeoFilters;
  format: ExportFormat;
}) {
  const filtered = filterStudentsByGeo(students, filters);
  const meta = baseMeta("Assessment completion", filters, filtered.length);

  if (format === "excel" || format === "csv") {
    await downloadTableInFormat(
      format,
      "assessment-completion",
      "Assessment completion",
      ASSESSMENT_COLUMNS,
      assessmentCompletionRows(filtered),
      meta,
    );
    return { count: filtered.length, filename: `assessment-completion.${format === "csv" ? "csv" : "xls"}` };
  }

  const completed = filtered.filter((s) => ["completed", "reviewed"].includes(s.assessment_status));
  if (!completed.length) throw new Error("No completed assessments match the current filters.");

  const files: Array<{ filename: string; blob: Blob }> = [];
  for (const student of completed) {
    const result = (await (await careerReportPdf()).downloadStudentCareerReport(student, {
      variant: "original",
      returnBlob: true,
    })) as { filename: string; blob: Blob };
    files.push(result);
  }

  const indexRows = assessmentCompletionRows(completed);
  const zipName = await downloadPdfZip(files, "assessment-completion-reports", indexRows);
  return { count: completed.length, filename: zipName };
}

const ANSWER_COLUMNS: ExportColumn[] = [
  { key: "ref", label: "Student reference" },
  { key: "name", label: "Student name" },
  { key: "q", label: "Q#" },
  { key: "section", label: "Section" },
  { key: "dimension", label: "Dimension" },
  { key: "question", label: "Question" },
  { key: "selected_label", label: "Option" },
  { key: "selected_answer", label: "Selected answer" },
];

function latestAssessmentFor(student: any, assessments: any[] = []) {
  const ref = student.student_ref || student.id;
  const email = String(student.email || "").toLowerCase();
  return (
    assessments.find(
      (row) =>
        row.student_ref === ref ||
        row.student_id === student.id ||
        String(row.student_email || "").toLowerCase() === email,
    ) || null
  );
}

export async function answersWithQuestionsRows(students: any[], assessments: any[] = []) {
  const { assessmentAnswerRows } = await studentAssessmentEngine();
  const rows: Record<string, unknown>[] = [];
  students.forEach((student) => {
    const assessment = latestAssessmentFor(student, assessments);
    assessmentAnswerRows(student, assessment).forEach((row) => {
      rows.push({
        ref: student.student_ref || "",
        name: student.full_name || "",
        ...row,
      });
    });
  });
  return rows;
}

/** Export selected assessment answers with full question text (PDF per student, or Excel/CSV table). */
export async function exportAnswersWithQuestionsPack({
  students,
  assessments = [],
  filters,
  format,
}: {
  students: any[];
  assessments?: any[];
  filters: ReportGeoFilters;
  format: ExportFormat;
}) {
  const filtered = filterStudentsByGeo(students, filters).filter((s) =>
    ["completed", "reviewed"].includes(s.assessment_status),
  );
  if (!filtered.length) {
    throw new Error("No completed assessments match the current student filters.");
  }

  const meta = baseMeta("Selected answers with questions", filters, filtered.length);

  if (format === "excel" || format === "csv") {
    await downloadTableInFormat(
      format,
      "answers-with-questions",
      "Answers with questions",
      ANSWER_COLUMNS,
      await answersWithQuestionsRows(filtered, assessments),
      meta,
    );
    return {
      count: filtered.length,
      filename: `answers-with-questions.${format === "csv" ? "csv" : "xls"}`,
    };
  }

  if (filtered.length === 1) {
    const student = filtered[0];
    const filename = (await (await studentAssessmentEngine()).downloadStudentAnswersPdf(
      student,
      latestAssessmentFor(student, assessments),
    )) as string;
    return { count: 1, filename };
  }

  const files: Array<{ filename: string; blob: Blob }> = [];
  for (const student of filtered) {
    const result = (await (await studentAssessmentEngine()).downloadStudentAnswersPdf(student, latestAssessmentFor(student, assessments), {
      returnBlob: true,
    })) as { filename: string; blob: Blob };
    files.push(result);
  }

  const zipName = await downloadPdfZip(
    files,
    "answers-with-questions",
    assessmentCompletionRows(filtered),
  );
  return { count: filtered.length, filename: zipName };
}

/** Assessment report PDFs for filtered completed students (single PDF or ZIP). */
export async function exportAssessmentReportsPack({
  students,
  assessments = [],
  guidance = [],
  filters,
  format,
}: {
  students: any[];
  assessments?: any[];
  guidance?: any[];
  filters: ReportGeoFilters;
  format: ExportFormat;
}) {
  const filtered = filterStudentsByGeo(students, filters).filter((s) =>
    ["completed", "reviewed"].includes(s.assessment_status),
  );
  if (!filtered.length) {
    throw new Error("No completed assessment reports match the current filters.");
  }

  const meta = baseMeta("Assessment reports", filters, filtered.length);

  if (format === "excel" || format === "csv") {
    await downloadTableInFormat(
      format,
      "assessment-reports",
      "Assessment reports",
      ASSESSMENT_COLUMNS,
      assessmentCompletionRows(filtered),
      meta,
    );
    return {
      count: filtered.length,
      filename: `assessment-reports.${format === "csv" ? "csv" : "xls"}`,
    };
  }

  const files: Array<{ filename: string; blob: Blob }> = [];
  for (const student of filtered) {
    const assessment = latestAssessmentFor(student, assessments);
    const studentGuidance = guidance.find((row) => row.student_ref === student.student_ref);
    const result = (await (await studentAssessmentEngine()).downloadStudentAssessmentPdf(student, assessment || student, studentGuidance, {
      returnBlob: true,
    })) as { filename: string; blob: Blob };
    files.push(result);
  }

  if (files.length === 1) {
    triggerDownload(files[0].blob, files[0].filename);
    return { count: 1, filename: files[0].filename };
  }

  const zipName = await downloadPdfZip(files, "assessment-reports", assessmentCompletionRows(filtered));
  return { count: filtered.length, filename: zipName };
}

const EDIT_COLUMNS: ExportColumn[] = [
  { key: "ref", label: "Student reference" },
  { key: "name", label: "Student name" },
  { key: "institution", label: "Institution" },
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "grade", label: "Class / year" },
  { key: "edited_at", label: "Edited on" },
  { key: "edited_by", label: "Edited by" },
  { key: "clusters", label: "Top clusters" },
  { key: "macro", label: "Macro profile" },
  { key: "actions", label: "Actions / pathways summary" },
];

export function editReportRows(students: any[]) {
  return students.filter(hasEditedCareerReport).map((student) => {
    const plan = student.edited_career_plan || {};
    const clusters = (plan.top_cluster_keys || []).join(", ");
    const actions = [
      ...(plan.colleges || []).slice(0, 2),
      ...(plan.entrance_exams || []).slice(0, 2),
      ...(plan.vocational || []).slice(0, 2),
    ]
      .filter(Boolean)
      .join(" · ");
    return {
      ref: student.student_ref || "",
      name: student.full_name || "",
      institution: student.school || "",
      district: student.district || "",
      block: student.block || "",
      grade: student.grade || "",
      edited_at: plan.updated_at || student.updated_date || "",
      edited_by: plan.updated_by || student.counsellor_name || "",
      clusters,
      macro: plan.macro_profile_key || student.macro_profile_key || "",
      actions: actions || "—",
    };
  });
}

export async function exportEditReportsPack({
  students,
  filters,
  format,
}: {
  students: any[];
  filters: ReportGeoFilters;
  format: ExportFormat;
}) {
  const filtered = filterStudentsByGeo(students, filters).filter(hasEditedCareerReport);
  const meta = baseMeta("Edit reports", filters, filtered.length);

  if (format === "excel" || format === "csv") {
    await downloadTableInFormat(format, "edit-reports", "Edit reports", EDIT_COLUMNS, editReportRows(filtered), meta);
    return { count: filtered.length, filename: `edit-reports.${format === "csv" ? "csv" : "xls"}` };
  }

  if (!filtered.length) throw new Error("No edited reports match the current filters.");

  if (filtered.length === 1) {
    const filename = (await (await careerReportPdf()).downloadStudentCareerReport(filtered[0], { variant: "edited" })) as string;
    return { count: 1, filename };
  }

  const files: Array<{ filename: string; blob: Blob }> = [];
  for (const student of filtered) {
    const result = (await (await careerReportPdf()).downloadStudentCareerReport(student, {
      variant: "edited",
      returnBlob: true,
    })) as { filename: string; blob: Blob };
    files.push(result);
  }
  const zipName = await downloadPdfZip(files, "edit-reports", editReportRows(filtered));
  return { count: filtered.length, filename: zipName };
}

const SESSION_COLUMNS: ExportColumn[] = [
  { key: "type", label: "Session type" },
  { key: "ref", label: "Session / request ref" },
  { key: "title", label: "Title / student" },
  { key: "institution", label: "Institution" },
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "date", label: "Date" },
  { key: "status", label: "Status" },
  { key: "outcome", label: "Attendance / outcome" },
];

function matchesGeoSession(row: any, filters: ReportGeoFilters, studentByRef: Map<string, any>) {
  const student = row.student_ref ? studentByRef.get(row.student_ref) : null;
  const district = row.district || student?.district || "";
  const block = row.block || student?.block || "";
  const institution = row.institution || row.school || student?.school || "";
  const cohort = row.cohort || student?.cohort || "";
  const grade = student?.grade || "";
  const q = (filters.q || "").trim().toLowerCase();

  if (filters.selectedRefs?.length) {
    const key = row.session_key || row.group_ref || row.request_ref || row.id;
    if (!filters.selectedRefs.includes(String(key)) && !filters.selectedRefs.includes(row.student_ref)) {
      return false;
    }
  }
  if (filters.district && district !== filters.district) return false;
  if (filters.block && block !== filters.block) return false;
  if (filters.institution && institution !== filters.institution) return false;
  if (filters.cohort && cohort !== filters.cohort) return false;
  if (filters.grade && grade !== filters.grade) return false;
  if (q) {
    const hay = `${row.name || ""} ${row.student_name || ""} ${row.group_ref || ""} ${row.request_ref || ""} ${institution}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

export function buildSessionRows({
  groups,
  requests,
  students,
  filters,
}: {
  groups: any[];
  requests: any[];
  students: any[];
  filters: ReportGeoFilters;
}) {
  const studentByRef = new Map(students.map((s) => [s.student_ref, s]));
  const groupRows = groups
    .filter((g) => g.status === "completed")
    .map((g) => ({
      type: "Group",
      ref: g.group_ref || g.id,
      title: g.name || "",
      institution: g.institution || "",
      district: g.district || "",
      block: g.block || "",
      date: g.scheduled_date || "",
      status: labelFor(g.status),
      outcome: g.attendance_rate != null ? `${g.attendance_rate}% attendance` : g.themes || "—",
      session_key: `group:${g.group_ref || g.id}`,
      raw: g,
      kind: "group" as const,
    }));

  const individualRows = requests
    .filter((r) => r.status === "completed")
    .map((r) => {
      const student = studentByRef.get(r.student_ref);
      return {
        type: "Individual",
        ref: r.request_ref || r.id,
        title: r.student_name || student?.full_name || "",
        institution: r.institution || student?.school || "",
        district: r.district || student?.district || "",
        block: r.block || student?.block || "",
        date: r.appointment_date || r.completed_date || r.request_date || "",
        status: labelFor(r.status),
        outcome: r.outcome || r.presenting_concern || "—",
        session_key: `request:${r.request_ref || r.id}`,
        student_ref: r.student_ref,
        raw: r,
        kind: "individual" as const,
      };
    });

  return [...groupRows, ...individualRows]
    .filter((row) => matchesGeoSession(row, filters, studentByRef))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export async function exportSessionReportsPack({
  groups,
  requests,
  students,
  participants = [],
  filters,
  format,
}: {
  groups: any[];
  requests: any[];
  students: any[];
  participants?: any[];
  filters: ReportGeoFilters;
  format: ExportFormat;
}) {
  const rows = buildSessionRows({ groups, requests, students, filters });
  const meta = baseMeta("Session reports", filters, rows.length);
  const tableRows = rows.map(({ raw: _r, kind: _k, session_key: _s, student_ref: _sr, ...rest }) => rest);

  if (format === "excel" || format === "csv") {
    await downloadTableInFormat(format, "session-reports", "Session reports", SESSION_COLUMNS, tableRows, meta);
    return { count: rows.length, filename: `session-reports.${format === "csv" ? "csv" : "xls"}` };
  }

  if (!rows.length) throw new Error("No completed sessions match the current filters.");

  const studentByRef = new Map(students.map((s) => [s.student_ref, s]));

  if (rows.length === 1) {
    const row = rows[0];
    if (row.kind === "group") {
      const members = participants.filter((p) => p.group_ref === row.raw.group_ref);
      const filename = (await (await groupSessionPdf()).downloadGroupSessionReport(row.raw, members)) as string;
      return { count: 1, filename };
    }
    const student = studentByRef.get(row.student_ref) || { full_name: row.title, student_ref: row.student_ref };
    const filename = (await (await studentAssessmentEngine()).downloadSessionReportPdf(student, row.raw, "individual")) as string;
    return { count: 1, filename };
  }

  const files: Array<{ filename: string; blob: Blob }> = [];
  for (const row of rows) {
    if (row.kind === "group") {
      const members = participants.filter((p) => p.group_ref === row.raw.group_ref);
      const result = (await (await groupSessionPdf()).downloadGroupSessionReport(row.raw, members, { returnBlob: true })) as {
        filename: string;
        blob: Blob;
      };
      files.push(result);
    } else {
      const student = studentByRef.get(row.student_ref) || { full_name: row.title, student_ref: row.student_ref };
      const result = (await (await studentAssessmentEngine()).downloadSessionReportPdf(student, row.raw, "individual", undefined, {
        returnBlob: true,
      })) as { filename: string; blob: Blob };
      files.push(result);
    }
  }

  const zipName = await downloadPdfZip(files, "session-reports", tableRows);
  return { count: rows.length, filename: zipName };
}

const MACRO_MENTORSHIP_COLUMNS: ExportColumn[] = [
  { key: "ref", label: "Group / session ref" },
  { key: "title", label: "Group" },
  { key: "domain", label: "Domain" },
  { key: "date", label: "Session date" },
  { key: "status", label: "Status" },
  { key: "members", label: "Members" },
  { key: "counsellor", label: "Counsellor" },
];

function macroStatusLabel(status: string) {
  if (status === "request") return "Request";
  if (status === "pending") return "Pending";
  if (status === "completed") return "Completed";
  return labelFor(status);
}

export function buildMacroMentorshipRows({
  sessions,
  students,
  filters,
}: {
  sessions: any[];
  students: any[];
  filters: ReportGeoFilters;
}) {
  const scopedRefs = new Set(
    filterStudentsByGeo(students, {
      ...filters,
      studentRef: "",
      selectedRefs: undefined,
    }).map((s) => s.student_ref),
  );
  const q = (filters.q || "").trim().toLowerCase();

  return sessions
    .filter((session) => {
      const members: string[] = session.member_refs || [];
      if (members.length && !members.some((ref) => scopedRefs.has(ref))) return false;
      if (filters.selectedRefs?.length) {
        const key = `macro:${session.id}`;
        if (!filters.selectedRefs.includes(key) && !filters.selectedRefs.includes(String(session.id))) {
          return false;
        }
      }
      if (filters.studentRef && !members.includes(filters.studentRef)) return false;
      if (q) {
        const hay = `${session.group_name || ""} ${session.domain || ""} ${session.group_ref || ""} ${session.counsellor_name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .map((session) => ({
      session_key: `macro:${session.id}`,
      ref: session.group_ref || session.id,
      title: session.group_name || "Macro Mentorship",
      domain: session.domain || "",
      date: session.session_date || "",
      status: macroStatusLabel(session.status),
      members: (session.member_refs || []).length,
      counsellor: session.counsellor_name || session.counsellor_email || "",
      raw: session,
    }))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export async function exportMacroMentorshipPack({
  sessions,
  students,
  filters,
  format,
}: {
  sessions: any[];
  students: any[];
  filters: ReportGeoFilters;
  format: ExportFormat;
}) {
  const rows = buildMacroMentorshipRows({ sessions, students, filters });
  const meta = baseMeta("Macro Mentorship", filters, rows.length);
  const tableRows = rows.map(({ raw: _r, session_key: _s, ...rest }) => rest);
  const studentByRef = new Map(students.map((s) => [s.student_ref, s]));

  if (format === "excel" || format === "csv") {
    await downloadTableInFormat(format, "macro-mentorship", "Macro Mentorship", MACRO_MENTORSHIP_COLUMNS, tableRows, meta);
    return { count: rows.length, filename: `macro-mentorship.${format === "csv" ? "csv" : "xls"}` };
  }

  if (!rows.length) throw new Error("No Macro Mentorship sessions match the current filters.");

  function sessionPdfRows(session: any) {
    return (session.member_refs || []).map((ref: string) => ({
      student: studentByRef.get(ref)?.full_name || ref,
      student_ref: ref,
      note: String(session.notes_by_ref?.[ref] || (session.status === "completed" ? "" : "—")),
    }));
  }

  if (rows.length === 1) {
    const session = rows[0].raw;
    await downloadTablePdf(
      `macro-mentorship-${session.group_name || session.id}`,
      "Macro Mentorship Report",
      session.domain || "Session",
      [
        { key: "student", label: "Student" },
        { key: "student_ref", label: "Reference" },
        { key: "note", label: "Note" },
      ],
      sessionPdfRows(session),
      [
        ...meta,
        ["Group", session.group_name || ""],
        ["Domain", session.domain || ""],
        ["Status", macroStatusLabel(session.status)],
        ["Counsellor", session.counsellor_name || session.counsellor_email || ""],
      ],
    );
    return { count: 1, filename: `macro-mentorship-${safeSlug(session.group_name || session.id)}.pdf` };
  }

  // Multi-session PDF: one summary table (detail notes stay on completed single downloads).
  await downloadTableInFormat("pdf", "macro-mentorship", "Macro Mentorship", MACRO_MENTORSHIP_COLUMNS, tableRows, meta);
  return { count: rows.length, filename: "macro-mentorship.pdf" };
}

const INDIVIDUAL_COLUMNS: ExportColumn[] = [
  { key: "ref", label: "Student reference" },
  { key: "name", label: "Student name" },
  { key: "institution", label: "Institution" },
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "grade", label: "Class / year" },
  { key: "assessment", label: "Assessment" },
  { key: "group", label: "Group counselling" },
  { key: "referral", label: "Individual counselling" },
  { key: "pathway", label: "Pathway / guidance" },
  { key: "followup", label: "Follow-up" },
  { key: "sessions", label: "Completed sessions" },
];

export function individualHistoryRows({
  students,
  requests,
  groups,
  guidance,
  followups,
}: {
  students: any[];
  requests: any[];
  groups: any[];
  guidance: any[];
  followups: any[];
}) {
  return students.map((student) => {
    const studentRequests = requests.filter((r) => r.student_ref === student.student_ref);
    const completedSessions = studentRequests.filter((r) => r.status === "completed").length;
    const studentGuidance = guidance.filter((g) => g.student_ref === student.student_ref);
    const studentFollowups = followups.filter((f) => f.student_ref === student.student_ref);
    const groupCount = groups.filter(
      (g) =>
        Array.isArray(g.member_refs) &&
        g.member_refs.includes(student.student_ref) &&
        g.status === "completed",
    ).length;

    return {
      ref: student.student_ref || "",
      name: student.full_name || "",
      institution: student.school || "",
      district: student.district || "",
      block: student.block || "",
      grade: student.grade || "",
      assessment: labelFor(student.assessment_status),
      group: groupCount ? `${groupCount} completed` : labelFor(student.group_status),
      referral: labelFor(student.referral_status),
      pathway: studentGuidance.length
        ? studentGuidance.map((g) => labelFor(g.status)).join(", ")
        : labelFor(student.pathway_status),
      followup: studentFollowups.length
        ? `${studentFollowups.filter((f) => f.status !== "closed").length} open`
        : labelFor(student.follow_up_status),
      sessions: completedSessions,
    };
  });
}

export async function exportIndividualReportsPack({
  students,
  requests,
  groups,
  guidance,
  followups,
  filters,
  format,
}: {
  students: any[];
  requests: any[];
  groups: any[];
  guidance: any[];
  followups: any[];
  filters: ReportGeoFilters;
  format: ExportFormat;
}) {
  const filtered = filterStudentsByGeo(students, filters);
  const rows = individualHistoryRows({ students: filtered, requests, groups, guidance, followups });
  const meta = baseMeta("Individual counselling history", filters, rows.length);

  if (format === "excel" || format === "csv" || format === "pdf") {
    // Table export for all three when bulk; PDF of full career report when single student selected for richer file.
    if (format === "pdf" && filtered.length === 1 && ["completed", "reviewed"].includes(filtered[0].assessment_status)) {
      const filename = (await (await careerReportPdf()).downloadStudentCareerReport(filtered[0], { variant: "original" })) as string;
      return { count: 1, filename };
    }
    if (format === "pdf" && filtered.length > 1) {
      const completed = filtered.filter((s) => ["completed", "reviewed"].includes(s.assessment_status));
      if (!completed.length) {
        await downloadTableInFormat("pdf", "individual-history", "Individual counselling history", INDIVIDUAL_COLUMNS, rows, meta);
        return { count: rows.length, filename: "individual-history.pdf" };
      }
      const files: Array<{ filename: string; blob: Blob }> = [];
      for (const student of completed) {
        const result = (await (await careerReportPdf()).downloadStudentCareerReport(student, {
          variant: "original",
          returnBlob: true,
        })) as { filename: string; blob: Blob };
        files.push(result);
      }
      const zipName = await downloadPdfZip(files, "individual-reports", rows);
      return { count: completed.length, filename: zipName };
    }
    await downloadTableInFormat(format, "individual-history", "Individual counselling history", INDIVIDUAL_COLUMNS, rows, meta);
    return { count: rows.length, filename: `individual-history.${format === "csv" ? "csv" : format === "excel" ? "xls" : "pdf"}` };
  }

  return { count: 0, filename: "" };
}

export function monthlySummaryRows(model: Record<string, unknown>) {
  return Object.entries(model).map(([key, value]) => ({
    indicator: key,
    value: typeof value === "object" ? JSON.stringify(value) : value,
  }));
}

export async function exportMonthlySummaryTable({
  format,
  rows,
  filters,
}: {
  format: ExportFormat;
  rows: Array<Record<string, unknown>>;
  filters?: ReportGeoFilters;
}) {
  const columns: ExportColumn[] = [
    { key: "section", label: "Section" },
    { key: "indicator", label: "Indicator" },
    { key: "value", label: "Value" },
  ];
  const meta = baseMeta("Monthly operational summary", filters || {}, rows.length);
  await downloadTableInFormat(format, "monthly-summary", "Monthly operational summary", columns, rows, meta);
  return { count: rows.length, filename: `monthly-summary.${format === "csv" ? "csv" : format === "excel" ? "xls" : "pdf"}` };
}

/** KPI snapshot from the counsellor overview (scoped by district / block / institution). */
export async function exportOverviewKpiSnapshot({
  format,
  kpis,
  coverage,
  filters,
}: {
  format: ExportFormat;
  kpis: Record<string, unknown>;
  coverage: { reached?: number; notReached?: number; registered?: number; eligible?: number };
  filters?: ReportGeoFilters;
}) {
  const rows: Array<Record<string, unknown>> = [
    { indicator: "Assigned students", value: kpis.assignedStudents ?? 0 },
    {
      indicator: "Assessed / pending",
      value: `${coverage.reached ?? 0} assessed · ${coverage.notReached ?? 0} pending`,
    },
    { indicator: "Assessment completion %", value: kpis.assessmentCompletionPct ?? 0 },
    { indicator: "Pending review", value: kpis.assessmentPendingReview ?? 0 },
    { indicator: "Counselling queue", value: kpis.counsellingQueue ?? kpis.openReferrals ?? 0 },
    { indicator: "Average wait (days)", value: kpis.averageWaitDays ?? 0 },
    { indicator: "Follow-ups overdue", value: kpis.followUpsOverdue ?? 0 },
    { indicator: "Open follow-ups", value: kpis.openFollowUps ?? 0 },
    { indicator: "Group sessions completed", value: kpis.groupsCompleted ?? 0 },
    { indicator: "Group sessions planned / scheduled", value: kpis.groupsPlanned ?? 0 },
  ];
  const columns: ExportColumn[] = [
    { key: "indicator", label: "Indicator" },
    { key: "value", label: "Value" },
  ];
  const meta = baseMeta("Counsellor overview KPIs", filters || {}, rows.length);
  await downloadTableInFormat(format, "overview-kpis", "Counsellor overview KPIs", columns, rows, meta);
  return {
    count: rows.length,
    filename: `overview-kpis.${format === "csv" ? "csv" : format === "excel" ? "xls" : "pdf"}`,
  };
}

export const CASELOAD_COLUMNS: ExportColumn[] = [
  { key: "ref", label: "Student reference" },
  { key: "name", label: "Student name" },
  { key: "institution", label: "Institution" },
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "grade", label: "Class / year" },
  { key: "cohort", label: "Cohort" },
  { key: "cluster", label: "Profile cluster" },
  { key: "assessment", label: "Assessment status" },
  { key: "group", label: "Group counselling" },
  { key: "referral", label: "Individual referral" },
  { key: "pathway", label: "Pathway plan" },
  { key: "followup", label: "Follow-up" },
  { key: "language", label: "Preferred language" },
];

export function caseloadRows(students: any[]) {
  return students.map((student) => ({
    ref: student.student_ref || "",
    name: student.full_name || "",
    institution: student.school || "",
    district: student.district || "",
    block: student.block || "",
    grade: student.grade || "",
    cohort: cohortLabel(student.cohort) || student.cohort || "",
    cluster: student.interest_cluster || "",
    assessment: labelFor(student.assessment_status),
    group: labelFor(student.group_status),
    referral: labelFor(student.referral_status),
    pathway: labelFor(student.pathway_status),
    followup: labelFor(student.follow_up_status),
    language: student.preferred_language || "",
  }));
}

export async function exportCaseloadInFormat({
  students,
  filters,
  format,
}: {
  students: any[];
  filters: ReportGeoFilters;
  format: ExportFormat;
}) {
  const rows = caseloadRows(students);
  const meta = baseMeta("Counsellor caseload", filters, rows.length);
  await downloadTableInFormat(format, "counsellor-caseload", "Counsellor caseload", CASELOAD_COLUMNS, rows, meta);
  return { count: rows.length, filename: `counsellor-caseload.${format === "csv" ? "csv" : format === "excel" ? "xls" : "pdf"}` };
}

export function groupSessionSummaryRows(group: any, participants: any[] = []) {
  return [
    {
      field: "Group ID",
      value: group.group_ref || group.id || "",
    },
    {
      field: "Name",
      value: group.name || "",
    },
    {
      field: "Institution",
      value: group.institution || "",
    },
    {
      field: "District",
      value: group.district || "",
    },
    {
      field: "Block",
      value: group.block || "",
    },
    {
      field: "Date",
      value: group.scheduled_date || "",
    },
    {
      field: "Status",
      value: labelFor(group.status),
    },
    {
      field: "Attendance rate",
      value: group.attendance_rate != null ? `${group.attendance_rate}%` : "—",
    },
    {
      field: "Participants",
      value: String(participants.length),
    },
    {
      field: "Themes",
      value: group.themes || group.common_discussion || "",
    },
    {
      field: "Recommendations",
      value: group.recommendations || "",
    },
  ];
}

export async function exportGroupSessionSummary({
  group,
  participants = [],
  format,
}: {
  group: any;
  participants?: any[];
  format: ExportFormat;
}) {
  const columns: ExportColumn[] = [
    { key: "field", label: "Field" },
    { key: "value", label: "Value" },
  ];
  const rows = groupSessionSummaryRows(group, participants);
  const meta: Array<[string, string]> = [
    ["Report", "Group session summary"],
    ["Group", group.group_ref || group.name || ""],
    ["Generated", new Date().toLocaleString("en-IN", { hour12: false })],
  ];
  await downloadTableInFormat(
    format,
    `group-session-${group.group_ref || group.id || "summary"}`,
    "Group session summary",
    columns,
    rows,
    meta,
  );
}
