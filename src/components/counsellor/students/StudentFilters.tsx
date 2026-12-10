"use client";

import { useMemo, useState } from "react";
import { Filter, RotateCcw } from "lucide-react";
import { inputCls, selectCls } from "@/components/counsellor/ui";
import { COHORTS } from "@/lib/counsellor";
import {
  CAREER_CLUSTERS,
  CLASS_11_12_STREAMS,
  CLASS_9_10_FOCUS,
  clusterOptionsForFilters,
  type CareerClusterKey,
  type CareerFilterState,
  type GradeBand,
  type StreamKey,
} from "@/lib/careerReport";

/** Programme cohort (ix_x / xi_xii / college) ↔ career report grade band. */
function cohortToGradeBand(cohort: string): GradeBand | "" {
  if (cohort === "ix_x") return "class_9_10";
  if (cohort === "xi_xii") return "class_11_12";
  if (cohort === "college") return "college";
  return "";
}

const EMPTY = {
  q: "",
  district: "",
  cohort: "",
  institution: "",
  block: "",
  grade: "",
  gradeBand: "" as GradeBand | "",
  stream: "" as StreamKey | "",
  focus910: "all",
  cluster: "" as CareerClusterKey | "",
  assessment: "",
  group: "",
  referral: "",
  pathway: "",
  followup: "",
};

export const emptyFilters = EMPTY;

const compactSelectCls =
  "h-7 w-full rounded-md border border-input/90 bg-card px-2 text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-ring/30 focus:border-primary/40";
const compactInputCls =
  "h-7 w-full rounded-md border border-input/90 bg-card px-2 text-[11px] text-foreground placeholder:text-muted-foreground/80 focus:outline-none focus:ring-1 focus:ring-ring/30 focus:border-primary/40";

export function StudentFilters({ filters, setFilters, options, resultCount, total, compact = false }) {
  const [expanded, setExpanded] = useState(false);
  const fieldCls = compact ? compactSelectCls : selectCls;
  const textCls = compact ? compactInputCls : inputCls;

  const careerFilterState: CareerFilterState = {
    gradeBand: filters.gradeBand || "",
    stream: filters.stream || "",
    focus910: filters.focus910 || "all",
    cluster: filters.cluster || "",
  };

  const clusterOptions = useMemo(() => {
    const scoped = clusterOptionsForFilters(careerFilterState);
    // Prefer canonical labels; fall back to whatever appears on caseload.
    const fromCaseload = options.clusters || [];
    const labels = new Set(scoped.map((c) => c.label));
    fromCaseload.forEach((label: string) => labels.add(label));
    return scoped.length ? scoped : CAREER_CLUSTERS.filter((c) => labels.has(c.label));
  }, [careerFilterState.gradeBand, careerFilterState.stream, careerFilterState.focus910, options.clusters]);

  const set = (key: string) => (event: { target: { value: string } }) => {
    if (key === "district") {
      setFilters({ ...filters, district: event.target.value, block: "", institution: "" });
      return;
    }
    if (key === "block") {
      setFilters({ ...filters, block: event.target.value, institution: "" });
      return;
    }
    setFilters({ ...filters, [key]: event.target.value });
  };

  const activeCount = Object.entries(filters).filter(([key, value]) => key !== "q" && value && value !== "all").length;

  const blockOptions = (options.blocks || []).filter((block: string) => {
    if (!filters.district || !options.districtBlocks) return true;
    const allowed = options.districtBlocks[filters.district];
    return !allowed || allowed.includes(block);
  });

  const institutionOptions = (options.institutions || []).filter((institution: string) => {
    if (filters.district && options.institutionMeta?.[institution]?.district !== filters.district) return false;
    if (filters.block && options.institutionMeta?.[institution]?.block !== filters.block) return false;
    return true;
  });

  return (
    <div className={compact ? "rounded-md border border-border/80 bg-card px-2.5 py-2" : "avenues-surface px-4 py-3.5"}>
      {compact && (
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Filters</p>
          <p className="text-[10.5px] tabular-nums text-muted-foreground">
            {resultCount} of {total}
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          value={filters.q}
          onChange={set("q")}
          placeholder={compact ? "Name or reference" : "Search by name, student reference or institution"}
          aria-label="Search students"
          className={`${textCls} ${compact ? "sm:max-w-[180px]" : "sm:max-w-xs"}`}
        />
        <select value={filters.district} onChange={set("district")} aria-label="District" className={`${fieldCls} sm:w-[150px]`}>
          <option value="">All districts</option>
          {(options.districts || []).map((district: string) => (
            <option key={district} value={district}>
              {district}
            </option>
          ))}
        </select>
        <select
          value={filters.cohort}
          onChange={(event) => {
            const cohort = event.target.value;
            setFilters({
              ...filters,
              cohort,
              gradeBand: cohortToGradeBand(cohort),
              stream: "",
              focus910: "all",
              cluster: "",
            });
          }}
          aria-label="Cohort"
          className={`${fieldCls} sm:w-[140px]`}
        >
          <option value="">All cohorts</option>
          {COHORTS.map((cohort) => (
            <option key={cohort.key} value={cohort.key}>
              {cohort.label}
            </option>
          ))}
        </select>

        {filters.gradeBand === "class_11_12" ? (
          <select
            value={filters.stream}
            onChange={(event) => setFilters({ ...filters, stream: event.target.value, cluster: "" })}
            aria-label="Stream"
            className={`${fieldCls} sm:w-[160px]`}
          >
            <option value="">All streams</option>
            {CLASS_11_12_STREAMS.map((stream) => (
              <option key={stream.key} value={stream.key}>
                {stream.label}
              </option>
            ))}
          </select>
        ) : filters.gradeBand === "class_9_10" ? (
          <select
            value={filters.focus910}
            onChange={(event) => setFilters({ ...filters, focus910: event.target.value, cluster: "" })}
            aria-label="Class 9-10 focus"
            className={`${fieldCls} sm:w-[160px]`}
          >
            {CLASS_9_10_FOCUS.map((focus) => (
              <option key={focus.key} value={focus.key}>
                {focus.label}
              </option>
            ))}
          </select>
        ) : null}

        <select
          value={filters.cluster}
          onChange={set("cluster")}
          aria-label="Profile cluster"
          className={`${fieldCls} sm:w-[170px]`}
        >
          <option value="">Any cluster ({clusterOptions.length})</option>
          {clusterOptions.map((cluster) => (
            <option key={cluster.key} value={cluster.key}>
              {cluster.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className={`inline-flex items-center gap-1 rounded-md border border-border font-medium text-muted-foreground transition-colors hover:text-foreground ${compact ? "h-7 px-2 text-[11px]" : "gap-1.5 px-2.5 py-1.5 text-[11.5px]"}`}
          aria-expanded={expanded}
        >
          <Filter className="h-3.5 w-3.5" aria-hidden="true" />
          More
          {activeCount > 0 && (
            <span className="rounded-full bg-primary/10 px-1.5 text-[10px] text-primary">{activeCount}</span>
          )}
        </button>

        {!compact && (
          <span className="ml-auto text-[10.5px] tabular-nums text-muted-foreground">
            {resultCount} of {total} students
          </span>
        )}
        <button
          type="button"
          onClick={() => setFilters({ ...EMPTY })}
          className={`inline-flex items-center gap-1 rounded-md text-muted-foreground hover:text-foreground ${compact ? "h-7 px-1.5 text-[10.5px]" : "px-1.5 py-1 text-[10.5px]"} ${compact ? "ml-auto" : ""}`}
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" /> Clear
        </button>
      </div>

      {expanded && (
        <div className={`grid gap-1.5 border-t border-border sm:grid-cols-3 lg:grid-cols-4 ${compact ? "mt-2 pt-2" : "mt-3 gap-2 pt-3"}`}>
          <select value={filters.block} onChange={set("block")} aria-label="Block" className={fieldCls}>
            <option value="">All blocks</option>
            {blockOptions.map((block: string) => (
              <option key={block} value={block}>
                {block}
              </option>
            ))}
          </select>
          <select
            value={filters.institution}
            onChange={set("institution")}
            aria-label="Institution"
            className={fieldCls}
          >
            <option value="">All institutions</option>
            {institutionOptions.map((institution: string) => (
              <option key={institution} value={institution}>
                {institution}
              </option>
            ))}
          </select>
          <select value={filters.grade} onChange={set("grade")} aria-label="Class or year" className={fieldCls}>
            <option value="">All classes / years</option>
            {options.grades.map((grade: string) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </select>
          <select
            value={filters.assessment}
            onChange={set("assessment")}
            aria-label="Assessment status"
            className={fieldCls}
          >
            <option value="">Any assessment</option>
            <option value="not_assigned">Not assigned</option>
            <option value="assigned">Assigned, not completed</option>
            <option value="completed">Completed</option>
            <option value="reviewed">Reviewed</option>
          </select>
          <select value={filters.group} onChange={set("group")} aria-label="Group counselling" className={fieldCls}>
            <option value="">Any group status</option>
            <option value="not_assigned">Not assigned</option>
            <option value="assigned">Assigned</option>
            <option value="completed">Completed</option>
          </select>
          <select value={filters.referral} onChange={set("referral")} aria-label="Individual referral" className={fieldCls}>
            <option value="">Any referral status</option>
            <option value="none">No referral</option>
            <option value="requested">Requested</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
          </select>
          <select value={filters.pathway} onChange={set("pathway")} aria-label="Pathway plan status" className={fieldCls}>
            <option value="">Any pathway plan status</option>
            <option value="not_applicable">Not applicable (IX–X)</option>
            <option value="not_started">Not started</option>
            <option value="draft">Draft</option>
            <option value="shared">Shared</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
          <select value={filters.followup} onChange={set("followup")} aria-label="Follow-up" className={fieldCls}>
            <option value="">Any follow-up status</option>
            <option value="none">None</option>
            <option value="open">Open</option>
            <option value="due">Due</option>
            <option value="overdue">Overdue</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      )}
    </div>
  );
}
