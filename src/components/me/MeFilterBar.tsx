"use client";

import { Filter, RotateCcw } from "lucide-react";
import { useMe } from "@/components/me/MeProvider";
import { Chip } from "@/components/client/ui";
import { activeFilterChips, num } from "@/lib/admin-model";

const selectCls =
  "h-8 w-full rounded-lg border border-input/90 bg-card px-2 text-[11.5px] text-foreground shadow-[var(--surface-shadow-sm)] transition-[border-color,box-shadow] duration-200 focus:outline-none focus:ring-2 focus:ring-ring/25 focus:border-primary/40";

export function MeFilterBar() {
  const { dataset, students, filters, update, clear } = useMe();
  const active = Object.entries(filters).filter(([key, value]) => value && key !== "search").length;
  const chips = activeFilterChips(filters);

  const institutionOptions = (dataset?.options.institutions || [])
    .filter((item) => !filters.block || item.block === filters.block)
    .map((item) => ({ value: item.name, label: item.name }));

  return (
    <div className="avenues-surface overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
        <div className="relative min-w-[190px] flex-1">
          <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={filters.search}
            onChange={(event) => update({ search: event.target.value })}
            placeholder="Search name, reference or institution"
            className="h-8 w-full rounded-lg border border-input/90 bg-background pl-8 pr-2 text-[11.5px] shadow-[var(--surface-shadow-sm)] transition-[border-color,box-shadow] duration-200 focus:outline-none focus:ring-2 focus:ring-ring/25 focus:border-primary/40"
          />
        </div>
        <p className="text-[10.5px] text-muted-foreground">
          <span className="font-semibold text-foreground">{num(students.length)}</span> shown
          {active > 0 ? ` · ${active} filter${active === 1 ? "" : "s"}` : ""}
        </p>
        {active > 0 && (
          <button
            type="button"
            onClick={clear}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[10.5px] font-medium text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" /> Clear
          </button>
        )}
      </div>

      <div className="grid gap-2 border-t border-border/70 px-3 py-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block min-w-0">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Verification</span>
          <select className={selectCls} value={filters.verification} onChange={(e) => update({ verification: e.target.value })}>
            <option value="">All statuses</option>
            <option value="awaiting">Awaiting verification</option>
            <option value="pending">Pending (not opened)</option>
            <option value="under_review">Under M&E review</option>
            <option value="verified">Verified</option>
            <option value="returned">Returned for correction</option>
            <option value="exception">Exception</option>
          </select>
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Block</span>
          <select className={selectCls} value={filters.block} onChange={(e) => update({ block: e.target.value })}>
            <option value="">All blocks</option>
            {(dataset?.options.blocks || []).map((block) => (
              <option key={block} value={block}>
                {block}
              </option>
            ))}
          </select>
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Institution</span>
          <select className={selectCls} value={filters.institution} onChange={(e) => update({ institution: e.target.value })}>
            <option value="">All institutions</option>
            {institutionOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Data quality</span>
          <select className={selectCls} value={filters.quality} onChange={(e) => update({ quality: e.target.value })}>
            <option value="">All quality states</option>
            <option value="reverification">Re-verification required</option>
            <option value="duplicate">Duplicate suspected</option>
            <option value="missing">Missing information</option>
            <option value="incorrect">Incorrect information</option>
            <option value="needs_correction">Needs correction</option>
          </select>
        </label>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-t border-border/70 px-3 py-2">
          {chips.map((chip) => (
            <Chip key={chip.key} tone="info">
              {chip.label}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}
