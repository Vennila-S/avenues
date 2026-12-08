import { useState } from "react";
import { Filter, RotateCcw } from "lucide-react";
import { inputCls, selectCls } from "@/components/counsellor/ui";
import { COHORTS, LANGUAGES } from "@/lib/counsellor";

const EMPTY = {
  q: "",
  cohort: "",
  institution: "",
  block: "",
  grade: "",
  cluster: "",
  assessment: "",
  group: "",
  referral: "",
  pathway: "",
  followup: "",
  language: "",
  access: "",
  mixed: "",
};

export const emptyFilters = EMPTY;

export function StudentFilters({ filters, setFilters, options, resultCount, total }) {
  const [expanded, setExpanded] = useState(false);

  const set = (key) => (event) => setFilters({ ...filters, [key]: event.target.value });
  const activeCount = Object.entries(filters).filter(([key, value]) => key !== "q" && value).length;

  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={filters.q}
          onChange={set("q")}
          placeholder="Search by name, student reference or institution"
          aria-label="Search students"
          className={`${inputCls} sm:max-w-xs`}
        />
        <select value={filters.cohort} onChange={set("cohort")} aria-label="Cohort" className={`${selectCls} sm:w-[150px]`}>
          <option value="">All cohorts</option>
          {COHORTS.map((cohort) => (
            <option key={cohort.key} value={cohort.key}>
              {cohort.label}
            </option>
          ))}
        </select>
        <select
          value={filters.institution}
          onChange={set("institution")}
          aria-label="Institution"
          className={`${selectCls} sm:w-[190px]`}
        >
          <option value="">All institutions</option>
          {options.institutions.map((institution) => (
            <option key={institution} value={institution}>
              {institution}
            </option>
          ))}
        </select>
        <select
          value={filters.assessment}
          onChange={set("assessment")}
          aria-label="Assessment status"
          className={`${selectCls} sm:w-[170px]`}
        >
          <option value="">Any assessment</option>
          <option value="not_assigned">Not assigned</option>
          <option value="assigned">Assigned, not completed</option>
          <option value="completed">Completed</option>
          <option value="reviewed">Reviewed</option>
        </select>

        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          aria-expanded={expanded}
        >
          <Filter className="h-3.5 w-3.5" aria-hidden="true" />
          More filters
          {activeCount > 0 && (
            <span className="rounded-full bg-primary/10 px-1.5 text-[10px] text-primary">{activeCount}</span>
          )}
        </button>

        <span className="ml-auto text-[10.5px] tabular-nums text-muted-foreground">
          {resultCount} of {total} students
        </span>
        <button
          type="button"
          onClick={() => setFilters({ ...EMPTY })}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" /> Clear
        </button>
      </div>

      {expanded && (
        <div className="mt-3 grid gap-2 border-t border-border pt-3 sm:grid-cols-3 lg:grid-cols-4">
          <select value={filters.block} onChange={set("block")} aria-label="Block" className={selectCls}>
            <option value="">All blocks</option>
            {options.blocks.map((block) => (
              <option key={block} value={block}>
                {block}
              </option>
            ))}
          </select>
          <select value={filters.grade} onChange={set("grade")} aria-label="Class or year" className={selectCls}>
            <option value="">All classes / years</option>
            {options.grades.map((grade) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </select>
          <select value={filters.cluster} onChange={set("cluster")} aria-label="Interest cluster" className={selectCls}>
            <option value="">Any interest cluster</option>
            {options.clusters.map((cluster) => (
              <option key={cluster} value={cluster}>
                {cluster}
              </option>
            ))}
          </select>
          <select value={filters.group} onChange={set("group")} aria-label="Group counselling" className={selectCls}>
            <option value="">Any group status</option>
            <option value="not_assigned">Not assigned</option>
            <option value="assigned">Assigned</option>
            <option value="completed">Completed</option>
          </select>
          <select value={filters.referral} onChange={set("referral")} aria-label="Individual referral" className={selectCls}>
            <option value="">Any referral status</option>
            <option value="none">No referral</option>
            <option value="requested">Requested</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
          </select>
          <select value={filters.pathway} onChange={set("pathway")} aria-label="Pathway plan" className={selectCls}>
            <option value="">Any guidance status</option>
            <option value="not_applicable">Not applicable (IX–X)</option>
            <option value="not_started">Not started</option>
            <option value="draft">Draft</option>
            <option value="in_review">In review</option>
            <option value="shared">Shared</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
          <select value={filters.followup} onChange={set("followup")} aria-label="Follow-up" className={selectCls}>
            <option value="">Any follow-up status</option>
            <option value="none">None</option>
            <option value="open">Open</option>
            <option value="due">Due</option>
            <option value="overdue">Overdue</option>
            <option value="closed">Closed</option>
          </select>
          <select value={filters.language} onChange={set("language")} aria-label="Preferred language" className={selectCls}>
            <option value="">Any language</option>
            {LANGUAGES.map((language) => (
              <option key={language} value={language}>
                {language}
              </option>
            ))}
          </select>
          <select value={filters.access} onChange={set("access")} aria-label="Accessibility support" className={selectCls}>
            <option value="">Any access need</option>
            <option value="yes">Accessibility support recorded</option>
            <option value="no">No support recorded</option>
          </select>
          <select value={filters.mixed} onChange={set("mixed")} aria-label="Profile" className={selectCls}>
            <option value="">Any profile</option>
            <option value="yes">Mixed / overlapping profile</option>
            <option value="no">Single dominant profile</option>
          </select>
        </div>
      )}
    </div>
  );
}