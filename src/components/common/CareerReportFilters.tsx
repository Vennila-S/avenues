"use client";

import {
  CAREER_CLUSTERS,
  CLASS_11_12_STREAMS,
  CLASS_9_10_FOCUS,
  GRADE_BANDS,
  clusterOptionsForFilters,
  emptyCareerFilters,
  type CareerFilterState,
} from "@/lib/careerReport";
import { cn } from "@/lib/utils";

const selectCls =
  "h-10 w-full rounded-xl border border-input/90 bg-card px-3 text-sm text-foreground shadow-[var(--surface-shadow-sm)] transition-[border-color,box-shadow] duration-200 focus:outline-none focus:ring-2 focus:ring-ring/25 focus:border-primary/40";

type Props = {
  value: CareerFilterState;
  onChange: (next: CareerFilterState) => void;
  className?: string;
  /** Compact mode for counsellor/admin toolbars */
  dense?: boolean;
  showClear?: boolean;
};

/**
 * Easy dropdown filters for students (and shared across roles).
 * Class 9–10 → focus area + clusters
 * Class 11–12 → stream (count of clusters changes by stream) + clusters
 */
export function CareerReportFilters({ value, onChange, className, dense, showClear = true }: Props) {
  const clusterOptions = clusterOptionsForFilters(value);
  const set = (patch: Partial<CareerFilterState>) => onChange({ ...value, ...patch });

  return (
    <div
      className={cn(
        "avenues-surface",
        dense ? "px-3 py-2.5" : "px-4 py-4",
        className,
      )}
    >
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Explore your report</p>
          <p className={cn("text-muted-foreground", dense ? "text-[11px]" : "text-sm")}>
            Pick class band, then stream (11–12) or focus (9–10), then a profile cluster.
          </p>
        </div>
        {showClear && (
          <button
            type="button"
            className="text-[11px] font-medium text-primary hover:underline"
            onClick={() => onChange({ ...emptyCareerFilters })}
          >
            Clear filters
          </button>
        )}
      </div>

      <div className={cn("grid gap-3", dense ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-4")}>
        <label className="block min-w-0">
          <span className="mb-1.5 block text-[11px] font-medium text-foreground">Class band</span>
          <select
            className={selectCls}
            value={value.gradeBand}
            aria-label="Class band"
            onChange={(event) =>
              set({
                gradeBand: event.target.value as CareerFilterState["gradeBand"],
                stream: "",
                focus910: "all",
                cluster: "",
              })
            }
          >
            <option value="">All classes</option>
            {GRADE_BANDS.map((band) => (
              <option key={band.key} value={band.key}>
                {band.label}
              </option>
            ))}
          </select>
        </label>

        {value.gradeBand === "class_11_12" ? (
          <label className="block min-w-0 sm:col-span-1 lg:col-span-2">
            <span className="mb-1.5 block text-[11px] font-medium text-foreground">Stream (Class 11–12)</span>
            <select
              className={selectCls}
              value={value.stream}
              aria-label="Stream"
              onChange={(event) =>
                set({
                  stream: event.target.value as CareerFilterState["stream"],
                  cluster: "",
                })
              }
            >
              <option value="">All streams</option>
              {CLASS_11_12_STREAMS.map((stream) => (
                <option key={stream.key} value={stream.key}>
                  {stream.label}
                </option>
              ))}
            </select>
          </label>
        ) : value.gradeBand === "class_9_10" ? (
          <label className="block min-w-0 sm:col-span-1 lg:col-span-2">
            <span className="mb-1.5 block text-[11px] font-medium text-foreground">Interest focus (Class 9–10)</span>
            <select
              className={selectCls}
              value={value.focus910}
              aria-label="Class 9-10 focus"
              onChange={(event) =>
                set({
                  focus910: event.target.value,
                  cluster: "",
                })
              }
            >
              {CLASS_9_10_FOCUS.map((focus) => (
                <option key={focus.key} value={focus.key}>
                  {focus.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="block min-w-0 sm:col-span-1 lg:col-span-2">
            <span className="mb-1.5 block text-[11px] font-medium text-foreground">Stream / focus</span>
            <select className={selectCls} disabled value="" aria-label="Stream or focus">
              <option value="">Select Class 9–10 or 11–12 first</option>
            </select>
          </label>
        )}

        <label className="block min-w-0">
          <span className="mb-1.5 block text-[11px] font-medium text-foreground">
            Profile cluster
            <span className="ml-1 font-normal text-muted-foreground">({clusterOptions.length})</span>
          </span>
          <select
            className={selectCls}
            value={value.cluster}
            aria-label="Profile cluster"
            onChange={(event) => set({ cluster: event.target.value as CareerFilterState["cluster"] })}
          >
            <option value="">All clusters</option>
            {clusterOptions.map((cluster) => (
              <option key={cluster.key} value={cluster.key}>
                {cluster.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {value.gradeBand === "class_11_12" && value.stream && (
        <p className="mt-3 text-[11px] text-muted-foreground">
          Showing {clusterOptions.length} of {CAREER_CLUSTERS.length} clusters for this stream — the list changes with the
          stream you pick.
        </p>
      )}
    </div>
  );
}
