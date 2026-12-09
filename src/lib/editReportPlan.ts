/**
 * Counsellor "Edit report" plan helpers — clusters → macro → colleges / exams /
 * vocational / soft skills, then saved on the student profile.
 */

import {
  CAREER_CLUSTER_BY_KEY,
  type CareerClusterKey,
  pathwaysFromClusters,
  resolveStudentCareerReport,
  streamRecommendationsFromTopClusters,
  type StudentCareerReport,
} from "@/lib/careerReport";
import { getContentRows } from "@/lib/counsellor-content";
import {
  MACRO_PROFILE_BY_KEY,
  type MacroProfileKey,
  effectiveMacroOf,
  macroForCluster,
  macroOutcomesOf,
} from "@/lib/macroProfiling";

export type EditedCareerPlan = {
  top_cluster_keys: CareerClusterKey[];
  macro_profile_key: MacroProfileKey | "";
  colleges: string[];
  entrance_exams: string[];
  vocational: string[];
  soft_skills: string[];
  updated_at?: string;
  updated_by?: string;
};

/** Original assessment view — ignores counsellor edit overlays. */
export function originalReportStudent(student: any) {
  if (!student) return student;
  const { edited_career_plan: _plan, edited_career_report: _report, ...rest } = student;
  return {
    ...rest,
    // Keep psychometric career_report; do not apply counsellor macro override here.
    macro_profile_key: undefined,
    macro_profile_source: undefined,
    edited_career_plan: undefined,
    edited_career_report: undefined,
  };
}

/** Edited action-plan view — uses saved edited report + plan when present. */
export function editedReportStudent(student: any) {
  if (!student?.edited_career_plan && !student?.edited_career_report) return null;
  const plan = student.edited_career_plan as EditedCareerPlan | undefined;
  // Prefer rebuilding from the plan so pathways/streams stay aligned with latest edits.
  const report = plan
    ? buildUpdatedCareerReport(originalReportStudent(student), plan)
    : student.edited_career_report;
  if (!report) return null;
  return {
    ...student,
    career_report: report,
    macro_profile_key: plan?.macro_profile_key || student.macro_profile_key,
    macro_profile_source: "counsellor",
    interest_cluster:
      CAREER_CLUSTER_BY_KEY[plan?.top_cluster_keys?.[0] as CareerClusterKey]?.label || student.interest_cluster,
    career_cluster_key: plan?.top_cluster_keys?.[0] || student.career_cluster_key,
  };
}

export function hasEditedCareerReport(student: any) {
  return Boolean(student?.edited_career_plan || student?.edited_career_report);
}

/** Guidance / pathway seeding: edited plan wins when present, else original assessment. */
export function guidanceSourceStudent(student: any) {
  return editedReportStudent(student) || originalReportStudent(student) || student;
}

function uniq(values: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const trimmed = String(value || "").trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function splitList(value?: string | null) {
  if (!value) return [];
  return uniq(
    String(value)
      .split(/[·|,;/]+/)
      .map((part) => part.trim())
      .filter(Boolean),
  );
}

export function defaultEditedPlan(student: any): EditedCareerPlan {
  const prior = student?.edited_career_plan as EditedCareerPlan | undefined;
  const report = resolveStudentCareerReport(originalReportStudent(student));
  const sorted = [...(report.clusterScores || [])].sort((a, b) => b.score - a.score);
  const topKeys = (prior?.top_cluster_keys?.length
    ? prior.top_cluster_keys
    : sorted.slice(0, 5).map((row) => row.key)
  ).filter((key) => CAREER_CLUSTER_BY_KEY[key]) as CareerClusterKey[];

  const topKey = topKeys[0] || sorted[0]?.key;
  const macro = prior?.macro_profile_key
    ? MACRO_PROFILE_BY_KEY[prior.macro_profile_key]
    : macroForCluster(topKey) || effectiveMacroOf(student);
  const outcomes = macroOutcomesOf({
    ...student,
    macro_profile_key: macro?.key,
    career_report: report,
  });

  const pathway = report.pathways?.[0];
  const collegeCatalog = getContentRows("college")
    .map((row) => String(row.collegeName || "").trim())
    .filter(Boolean);
  const examCatalog = getContentRows("entrance")
    .map((row) => String(row.examName || "").trim())
    .filter(Boolean);

  const pathwayExams = uniq([
    ...splitList(pathway?.entrance_exams),
    ...(pathway?.entranceExamRows || []).flatMap((row) => splitList(row.exams)),
  ]);

  return {
    top_cluster_keys: topKeys.length ? topKeys : (sorted.slice(0, 5).map((row) => row.key) as CareerClusterKey[]),
    macro_profile_key: (prior?.macro_profile_key || macro?.key || "") as MacroProfileKey | "",
    colleges: prior?.colleges?.length
      ? [...prior.colleges]
      : uniq([...splitList(pathway?.institutions), ...collegeCatalog]).slice(0, 8),
    entrance_exams: prior?.entrance_exams?.length
      ? [...prior.entrance_exams]
      : uniq([...pathwayExams, ...examCatalog]).slice(0, 8),
    vocational: prior?.vocational?.length ? [...prior.vocational] : [...(outcomes.vocationalTracks || [])],
    soft_skills: prior?.soft_skills?.length ? [...prior.soft_skills] : [...(outcomes.softSkills || [])],
  };
}

/** Move a cluster into the top set (or reorder within top). Updates macro from new #1. */
export function applyTopClusterChange(
  plan: EditedCareerPlan,
  clusterKey: CareerClusterKey,
  action: "promote" | "demote" | "make_top" | "set_rank",
  rank?: number,
): EditedCareerPlan {
  let top = [...plan.top_cluster_keys].filter((key) => key !== clusterKey);

  if (action === "promote" || action === "make_top") {
    top = action === "make_top" ? [clusterKey, ...top] : [...top, clusterKey];
  } else if (action === "set_rank" && typeof rank === "number") {
    top.splice(Math.max(0, Math.min(rank, top.length)), 0, clusterKey);
  }
  // demote = already removed

  top = top.slice(0, 5) as CareerClusterKey[];
  if (!top.length) top = [clusterKey];

  const macro = macroForCluster(top[0]);
  const nextMacroKey = macro?.key || plan.macro_profile_key;
  const macroChanged = nextMacroKey && nextMacroKey !== plan.macro_profile_key;
  const defaults = macroChanged && nextMacroKey ? MACRO_PROFILE_BY_KEY[nextMacroKey] : null;

  return {
    ...plan,
    top_cluster_keys: top,
    macro_profile_key: nextMacroKey || "",
    soft_skills: defaults ? [...defaults.softSkills] : plan.soft_skills,
    vocational: defaults ? [...defaults.vocationalTracks] : plan.vocational,
  };
}

export function reorderTopClusters(plan: EditedCareerPlan, fromIndex: number, toIndex: number): EditedCareerPlan {
  const top = [...plan.top_cluster_keys];
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= top.length || toIndex >= top.length) return plan;
  const [moved] = top.splice(fromIndex, 1);
  top.splice(toIndex, 0, moved);
  const macro = macroForCluster(top[0]);
  const nextMacroKey = macro?.key || plan.macro_profile_key;
  const macroChanged = nextMacroKey && nextMacroKey !== plan.macro_profile_key;
  const defaults = macroChanged && nextMacroKey ? MACRO_PROFILE_BY_KEY[nextMacroKey] : null;
  return {
    ...plan,
    top_cluster_keys: top,
    macro_profile_key: nextMacroKey || "",
    soft_skills: defaults ? [...defaults.softSkills] : plan.soft_skills,
    vocational: defaults ? [...defaults.vocationalTracks] : plan.vocational,
  };
}

/** Rebuild career_report cluster order + pathways with counsellor plan overlays. */
export function buildUpdatedCareerReport(student: any, plan: EditedCareerPlan): StudentCareerReport {
  const current = resolveStudentCareerReport(originalReportStudent(student));
  const scoreByKey = Object.fromEntries((current.clusterScores || []).map((row) => [row.key, row.score]));
  const maxScore = Math.max(70, ...Object.values(scoreByKey).map(Number), 70);

  const reordered = [
    ...plan.top_cluster_keys.map((key, index) => ({
      key,
      label: CAREER_CLUSTER_BY_KEY[key]?.label || key,
      score: Math.max(scoreByKey[key] || 55, maxScore - index * 2),
    })),
    ...(current.clusterScores || [])
      .filter((row) => !plan.top_cluster_keys.includes(row.key))
      .map((row) => ({ ...row, score: Math.min(row.score, maxScore - plan.top_cluster_keys.length * 2 - 1) })),
  ];

  const pathways = pathwaysFromClusters(reordered, "undecided", 8).map((pathway, index) => {
    if (index > 0) {
      return {
        ...pathway,
        vocational: plan.vocational.join(" · ") || pathway.vocational,
      };
    }
    return {
      ...pathway,
      institutions: plan.colleges.join(" · ") || pathway.institutions,
      entrance_exams: plan.entrance_exams.join(" · ") || pathway.entrance_exams,
      vocational: plan.vocational.join(" · ") || pathway.vocational,
    };
  });

  const streamRecommendations = streamRecommendationsFromTopClusters(
    plan.top_cluster_keys,
    current.streamRecommendations,
  );
  const primaryStream = streamRecommendations.find((row) => row.status === "primary");

  return {
    ...current,
    clusterScores: reordered,
    pathways,
    streamRecommendations,
    recommendedStreamKey: primaryStream?.key || current.recommendedStreamKey,
  };
}

export function collegeCatalogOptions() {
  return uniq(getContentRows("college").map((row) => String(row.collegeName || "")).filter(Boolean));
}

export function entranceCatalogOptions() {
  return uniq(getContentRows("entrance").map((row) => String(row.examName || "")).filter(Boolean));
}

export function toggleListItem(list: string[], value: string) {
  const trimmed = value.trim();
  if (!trimmed) return list;
  const exists = list.some((item) => item.toLowerCase() === trimmed.toLowerCase());
  if (exists) return list.filter((item) => item.toLowerCase() !== trimmed.toLowerCase());
  return [...list, trimmed];
}

export function addListItem(list: string[], value: string) {
  const trimmed = value.trim();
  if (!trimmed) return list;
  if (list.some((item) => item.toLowerCase() === trimmed.toLowerCase())) return list;
  return [...list, trimmed];
}

export function removeListItem(list: string[], value: string) {
  return list.filter((item) => item !== value);
}
