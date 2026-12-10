import { useState } from "react";
import { ChevronDown, Filter, RotateCcw } from "lucide-react";
import { useClient } from "@/components/client/ClientProvider";
import { Chip } from "@/components/client/ui";
import {
  AGE_LABEL,
  CATEGORY_LABEL,
  COHORT_LABEL,
  GENDER_LABEL,
  PERIOD_MODES,
  activeFilters,
  monthLabel,
} from "@/lib/client-model";
import { cn } from "@/lib/utils";

const selectCls =
  "h-8 w-full rounded-md border border-input bg-card px-2 text-[11.5px] text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30";

function Select({ label, value, onChange, options, placeholder = "All" }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{label}</span>
      <select className={selectCls} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FilterBar() {
  const { model, filters, update, setPeriod, clear } = useClient();
  const [open, setOpen] = useState(false);
  const options = model.options;
  const chips = activeFilters(filters, model.meta.period);
  const mode = filters.period.mode;

  const changeMode = (nextMode) => {
    if (nextMode === "month") {
      setPeriod({ mode: nextMode, month: filters.period.month || options.months[0] || "" });
    } else if (nextMode === "quarter") {
      setPeriod({ mode: nextMode, quarter: filters.period.quarter || options.quarters[0] || "" });
    } else if (nextMode === "custom") {
      setPeriod({
        mode: nextMode,
        from: filters.period.from || model.meta.period.from || `${new Date().getFullYear()}-01-01`,
        to: filters.period.to || model.meta.period.to || new Date().toISOString().slice(0, 10),
      });
    } else {
      setPeriod({ mode: "overall" });
    }
  };

  return (
    <div className="border-b border-border bg-secondary/30 print:hidden">
      <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center gap-2 px-4 py-2 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors",
            open ? "border-primary/40 bg-card text-primary" : "border-border bg-card text-foreground hover:text-primary",
          )}
          aria-expanded={open}
        >
          <Filter className="h-3 w-3" aria-hidden="true" />
          Filters
          {chips.length > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-[9.5px] font-bold text-primary-foreground">{chips.length}</span>
          )}
          <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </button>

        <p className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">
          <span className="font-semibold text-foreground">{model.meta.period.label}</span>
          <span className="mx-1.5 text-border">|</span>
          {chips.length ? chips.map((chip) => chip.label).join(" · ") : "All programme records in your authorised scope"}
        </p>

        {chips.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-medium text-muted-foreground hover:text-primary"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Clear filters
          </button>
        )}
      </div>

      {open && (
        <div className="mx-auto w-full max-w-[1320px] border-t border-border/70 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">
                Reporting period
              </span>
              <div className="inline-flex flex-wrap gap-1 rounded-full border border-primary/15 bg-primary/[0.07] p-1">
                {PERIOD_MODES.map((option) => {
                  const active = mode === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => changeMode(option.key)}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-[12px] font-medium tracking-tight transition-all",
                        active
                          ? "bg-primary font-semibold text-primary-foreground shadow-[var(--surface-shadow-sm)]"
                          : "text-foreground/80 hover:bg-card/70 hover:text-foreground",
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {mode === "month" && (
              <label className="block">
                <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Month</span>
                <select
                  className={selectCls}
                  value={filters.period.month}
                  onChange={(event) => setPeriod({ month: event.target.value })}
                >
                  {options.months.map((key) => (
                    <option key={key} value={key}>
                      {monthLabel(key)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {mode === "quarter" && (
              <label className="block">
                <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Quarter</span>
                <select
                  className={selectCls}
                  value={filters.period.quarter}
                  onChange={(event) => setPeriod({ quarter: event.target.value })}
                >
                  {options.quarters.map((key) => (
                    <option key={key} value={key}>
                      {key.replace("-", " ")}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {mode === "custom" && (
              <>
                <label className="block">
                  <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">From</span>
                  <input
                    type="date"
                    className={selectCls}
                    value={filters.period.from}
                    onChange={(event) => setPeriod({ from: event.target.value })}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">To</span>
                  <input
                    type="date"
                    className={selectCls}
                    value={filters.period.to}
                    onChange={(event) => setPeriod({ to: event.target.value })}
                  />
                </label>
              </>
            )}

            <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              <Select
                label="District"
                value={filters.district}
                onChange={(value) => update({ district: value })}
                options={options.districts.map((value) => ({ value, label: value }))}
                placeholder="All districts"
              />
              <Select
                label="Block"
                value={filters.block}
                onChange={(value) => update({ block: value })}
                options={options.blocks.map((value) => ({ value, label: value }))}
                placeholder="All blocks"
              />
              <Select
                label="Institution"
                value={filters.institution}
                onChange={(value) => update({ institution: value })}
                options={options.institutions.map((value) => ({ value, label: value }))}
                placeholder="All institutions"
              />
              <Select
                label="Institution category"
                value={filters.category}
                onChange={(value) => update({ category: value })}
                options={options.categories.map((value) => ({ value, label: CATEGORY_LABEL[value] }))}
                placeholder="All categories"
              />
              <Select
                label="Class / year"
                value={filters.classYear}
                onChange={(value) => update({ classYear: value })}
                options={options.classes.map((value) => ({ value, label: value }))}
                placeholder="All classes"
              />
              <Select
                label="Cohort"
                value={filters.cohort}
                onChange={(value) => update({ cohort: value })}
                options={options.cohorts.map((value) => ({ value, label: COHORT_LABEL[value] }))}
                placeholder="All cohorts"
              />
              <Select
                label="Gender"
                value={filters.gender}
                onChange={(value) => update({ gender: value })}
                options={options.genders.map((value) => ({ value, label: GENDER_LABEL[value] }))}
                placeholder="All genders"
              />
              <Select
                label="Age group"
                value={filters.ageGroup}
                onChange={(value) => update({ ageGroup: value })}
                options={options.ageGroups.map((value) => ({ value, label: AGE_LABEL[value] }))}
                placeholder="All ages"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {chips.length ? (
              chips.map((chip) => (
                <Chip key={chip.key} tone="ember">
                  {chip.label}
                </Chip>
              ))
            ) : (
              <p className="text-[10.5px] text-muted-foreground">
                No filters applied — showing the full authorised programme scope.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}