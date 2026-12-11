import {
  CAREER_CLUSTERS,
  REPORT_APTITUDES,
  REPORT_LEARNING_STYLES,
  REPORT_MBTI_TYPES,
  REPORT_MOTIVATIONS,
  REPORT_RIASEC,
  REPORT_STREAM_OPTIONS,
  REPORT_SUBJECTS,
  resolveStudentCareerReport,
} from "@/lib/careerReport";
import { MACRO_PROFILES, effectiveMacroOf } from "@/lib/macroProfiling";
import { pct } from "@/lib/counsellor";
import {
  downloadMultiSheetExcel,
  downloadTableCsv,
  downloadTablePdf,
  type ExportColumn,
} from "@/lib/reportExports";
import { filtersSummary, type ReportGeoFilters } from "@/lib/counsellorReportExports";

export type NamedShare = {
  key: string;
  name: string;
  count: number;
  pct: number;
  avgScore?: number;
};

export type StudentReportOverviewModel = {
  completedCount: number;
  totalInScope: number;
  completionPct: number;
  macro: NamedShare[];
  cluster: NamedShare[];
  subject: NamedShare[];
  stream: NamedShare[];
  interest: NamedShare[];
  personality: NamedShare[];
  learning: NamedShare[];
  motivation: NamedShare[];
  aptitude: NamedShare[];
};

type Acc = { key: string; name: string; count: number; scoreSum: number; scoreN: number };
type CatalogItem = { key: string; name: string };

function bumpCount(map: Map<string, Acc>, key: string, name: string, score?: number) {
  const row = map.get(key) || { key, name, count: 0, scoreSum: 0, scoreN: 0 };
  row.count += 1;
  if (typeof score === "number" && !Number.isNaN(score)) {
    row.scoreSum += score;
    row.scoreN += 1;
  }
  map.set(key, row);
}

function bumpScore(map: Map<string, Acc>, key: string, name: string, score?: number) {
  const row = map.get(key) || { key, name, count: 0, scoreSum: 0, scoreN: 0 };
  if (typeof score === "number" && !Number.isNaN(score)) {
    row.scoreSum += score;
    row.scoreN += 1;
    row.count = row.scoreN;
  }
  map.set(key, row);
}

/** Fill every taxonomy type so charts show all categories with student % (0 when none). */
function toSharesComplete(
  map: Map<string, Acc>,
  total: number,
  catalog: readonly CatalogItem[],
  opts: { mode?: "share" | "score"; includeExtras?: boolean } = {},
): NamedShare[] {
  const mode = opts.mode || "share";
  const known = new Set(catalog.map((item) => item.key));
  const rows: NamedShare[] = catalog.map((item) => {
    const acc = map.get(item.key);
    const count = acc?.count || 0;
    const avgScore = acc?.scoreN ? Math.round(acc.scoreSum / acc.scoreN) : undefined;
    return {
      key: item.key,
      name: item.name,
      count,
      pct: mode === "score" ? avgScore ?? 0 : pct(count, Math.max(total, 1)),
      avgScore,
    };
  });

  if (opts.includeExtras) {
    for (const acc of map.values()) {
      if (known.has(acc.key)) continue;
      const avgScore = acc.scoreN ? Math.round(acc.scoreSum / acc.scoreN) : undefined;
      rows.push({
        key: acc.key,
        name: acc.name,
        count: acc.count,
        pct: mode === "score" ? avgScore ?? 0 : pct(acc.count, Math.max(total, 1)),
        avgScore,
      });
    }
  }

  return rows.sort(
    (a, b) =>
      (mode === "score" ? (b.avgScore || 0) - (a.avgScore || 0) : b.count - a.count) ||
      a.name.localeCompare(b.name),
  );
}

function isAssessmentComplete(student: any) {
  return ["completed", "reviewed"].includes(student.assessment_status);
}

/** Aggregate completed-assessment reports into full-taxonomy share charts. */
export function buildStudentReportOverview(caseload: any[] = []): StudentReportOverviewModel {
  const totalInScope = caseload.length;
  const completed = caseload.filter(isAssessmentComplete);
  const completedCount = completed.length;

  const macro = new Map<string, Acc>();
  const cluster = new Map<string, Acc>();
  const subject = new Map<string, Acc>();
  const stream = new Map<string, Acc>();
  const interest = new Map<string, Acc>();
  const personality = new Map<string, Acc>();
  const learning = new Map<string, Acc>();
  const motivation = new Map<string, Acc>();
  const aptitude = new Map<string, Acc>();

  completed.forEach((student) => {
    const report = resolveStudentCareerReport(student);
    const dims = report.dimensions;
    const macroProfile = effectiveMacroOf({ ...student, career_report: report });

    if (macroProfile) bumpCount(macro, macroProfile.key, macroProfile.label);
    else bumpCount(macro, "unassigned", "Not profiled");

    // Average suitability across every cluster so all 21 bars fill on the overview.
    (report.clusterScores || []).forEach((item) => {
      bumpScore(cluster, item.key, item.label || item.key, item.score);
    });

    (report.subjectScores || []).forEach((item) => {
      bumpScore(subject, item.subject, item.subject, item.score);
    });

    const primaryStream =
      report.streamRecommendations?.find((item) => item.status === "primary") ||
      report.streamRecommendations?.[0];
    if (primaryStream?.title) {
      bumpCount(stream, primaryStream.key || primaryStream.title, primaryStream.title);
    } else if (student.recommended_stream || student.stream) {
      const label = student.recommended_stream || student.stream;
      bumpCount(stream, label, label);
    }

    if (dims?.personality?.type) {
      bumpCount(personality, dims.personality.type, dims.personality.type);
    }

    // Score averages for every RIASEC / VARK / motivation / aptitude type (not only the top pick).
    (dims?.interest || []).forEach((item) => {
      bumpScore(interest, item.key || item.label, item.label, item.score);
    });
    (dims?.learning || []).forEach((item) => {
      bumpScore(learning, item.key || item.label, item.label, item.score);
    });
    (dims?.motivation || []).forEach((item) => {
      bumpScore(motivation, item.key || item.label, item.label, item.score);
    });
    (dims?.aptitude || []).forEach((item) => {
      bumpScore(aptitude, item.key || item.label, item.label, item.score);
    });
  });

  return {
    completedCount,
    totalInScope,
    completionPct: pct(completedCount, Math.max(totalInScope, 1)),
    macro: toSharesComplete(
      macro,
      completedCount,
      MACRO_PROFILES.map((row) => ({ key: row.key, name: row.label })),
      { includeExtras: true },
    ),
    cluster: toSharesComplete(
      cluster,
      completedCount,
      CAREER_CLUSTERS.map((row) => ({ key: row.key, name: row.label })),
      { mode: "score" },
    ),
    subject: toSharesComplete(
      subject,
      completedCount,
      REPORT_SUBJECTS.map((name) => ({ key: name, name })),
      { mode: "score" },
    ),
    stream: toSharesComplete(
      stream,
      completedCount,
      REPORT_STREAM_OPTIONS.map((row) => ({ key: row.key, name: row.name })),
      { includeExtras: true },
    ),
    interest: toSharesComplete(interest, completedCount, REPORT_RIASEC, { mode: "score" }),
    personality: toSharesComplete(personality, completedCount, REPORT_MBTI_TYPES),
    learning: toSharesComplete(learning, completedCount, REPORT_LEARNING_STYLES, { mode: "score" }),
    motivation: toSharesComplete(motivation, completedCount, REPORT_MOTIVATIONS, { mode: "score" }),
    aptitude: toSharesComplete(aptitude, completedCount, REPORT_APTITUDES, { mode: "score" }),
  };
}

export async function exportStudentReportOverviewPack({
  model,
  filters = {},
  format,
}: {
  model: StudentReportOverviewModel;
  filters?: ReportGeoFilters;
  format: "pdf" | "excel" | "csv";
}) {
  if (!model.completedCount) {
    throw new Error("No completed assessments in the current scope to export.");
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const base = `student-report-overview-${stamp}`;
  const meta: Array<[string, string]> = [
    ["Generated", new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })],
    ["Applied filters", filtersSummary(filters)],
    ["Completed assessments", String(model.completedCount)],
    ["Students in scope", String(model.totalInScope)],
    ["Completion %", `${model.completionPct}%`],
  ];

  const shareCols: ExportColumn[] = [
    { key: "dimension", label: "Dimension" },
    { key: "name", label: "Category" },
    { key: "count", label: "Students" },
    { key: "pct", label: "Share %" },
    { key: "avgScore", label: "Avg score" },
  ];

  const pack = (dimension: string, rows: NamedShare[]) =>
    rows.map((row) => ({
      dimension,
      name: row.name,
      count: row.count,
      pct: `${row.pct}%`,
      avgScore: row.avgScore ?? "",
    }));

  const rows = [
    ...pack("Macro", model.macro),
    ...pack("Cluster", model.cluster),
    ...pack("Subject", model.subject),
    ...pack("Stream", model.stream),
    ...pack("Interest", model.interest),
    ...pack("Personality", model.personality),
    ...pack("Learning style", model.learning),
    ...pack("Motivation", model.motivation),
    ...pack("Aptitude", model.aptitude),
  ];

  if (format === "csv") {
    downloadTableCsv(base, shareCols, rows, meta);
  } else if (format === "excel") {
    downloadMultiSheetExcel(base, [
      {
        sheetName: "Summary",
        columns: [
          { key: "metric", label: "Metric" },
          { key: "value", label: "Value" },
        ],
        rows: [
          { metric: "Completed assessments", value: model.completedCount },
          { metric: "Students in scope", value: model.totalInScope },
          { metric: "Completion %", value: `${model.completionPct}%` },
        ],
        meta,
      },
      { sheetName: "Distributions", columns: shareCols, rows },
    ]);
  } else {
    await downloadTablePdf(
      base,
      "Student report overview",
      "Aggregate psychometric shares for students who completed assessment — full Sameera taxonomy.",
      shareCols,
      rows,
      meta,
    );
  }

  return { filename: `${base}.${format === "excel" ? "xls" : format}`, count: rows.length };
}
