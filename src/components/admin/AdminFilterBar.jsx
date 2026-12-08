import { useState } from "react";
import { ChevronDown, Filter, RotateCcw } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { Chip } from "@/components/client/ui";
import { CATEGORY_LABEL, COHORT_LABEL, GENDER_LABEL, activeFilterChips, num } from "@/lib/admin-model";
import { cn } from "@/lib/utils";

const selectCls =
  "h-8 w-full rounded-md border border-input bg-card px-2 text-[11.5px] text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30";

function Select({ label, value, onChange, options, placeholder }) {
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

export function AdminFilterBar({ children }) {
  const { dataset, students, filters, update, clear } = useAdmin();
  const [expanded, setExpanded] = useState(false);
  const options = dataset?.options;
  const active = Object.entries(filters).filter(([key, value]) => value && key !== "search").length;

  const institutionOptions = (dataset?.options.institutions || [])
    .filter((item) => !filters.block || item.block === filters.block)
    .map((item) => ({ value: item.name, label: item.name }));

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <div className="relative min-w-[190px] flex-1">
          <input
            value={filters.search}
            onChange={(event) => update({ search: event.target.value })}
            placeholder="Search name, reference, institution or block"
            aria-label="Search student records"
            className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-[11.5px] focus:outline-none focus:ring-2 focus:ring-ring/30"
          />
        </div>
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-[11px] font-semibold hover:text-primary"
        >
          <Filter className="h-3 w-3" aria-hidden="true" />
          Filters
          {active > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-[9.5px] font-bold text-primary-foreground">{active}</span>
          )}
          <ChevronDown className={expanded ? "h-3 w-3 rotate-180" : "h-3 w-3"} aria-hidden="true" />
        </button>
        <button type="button" onClick={clear} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-medium text-muted-foreground hover:text-primary">
          <RotateCcw className="h-3 w-3" aria-hidden="true" /> Clear filters
        </button>
      </div>

      {expanded && (
        <div className="grid gap-2 border-t border-border/70 px-3 py-3 sm:grid-cols-3 lg:grid-cols-4">
          <Field label="Student reference" value={filters.ref} onChange={(value) => update({ ref: value })} placeholder="EKH-2026-…" />
          <Field label="Student name" value={filters.name} onChange={(value) => update({ name: value })} placeholder="Name contains" />
          <SelectField
            label="Institution"
            value={filters.institution}
            onChange={(value) => update({ institution: value })}
            options={institutionOptions}
            placeholder="All institutions"
          />
          <SelectField
            label="Block"
            value={filters.block}
            onChange={(value) => update({ block: value })}
            options={(dataset?.options.blocks || []).map((value) => ({ value, label: value }))}
            placeholder="All blocks"
          />
          <SelectField
            label="Institution category"
            value={filters.category}
            onChange={(value) => update({ category: value })}
            options={[
              { value: "government", label: "Government" },
              { value: "government_aided", label: "Government aided" },
              { value: "private", label: "Private" },
              { value: "other", label: "Other" },
            ]}
            placeholder="All categories"
          />
          <SelectField
            label="Class / year"
            value={filters.classYear}
            onChange={(value) => update({ classYear: value })}
            options={(dataset?.options.classes || []).map((value) => ({ value, label: value }))}
            placeholder="All classes"
          />
          <SelectField
            label="Cohort"
            value={filters.cohort}
            onChange={(value) => update({ cohort: value })}
            options={[
              { value: "ix_x", label: "Classes IX–X" },
              { value: "xi_xii", label: "Classes XI–XII" },
              { value: "college", label: "College" },
            ]}
            placeholder="All cohorts"
          />
          <SelectField
            label="Registration status"
            value={filters.registration}
            onChange={(value) => update({ registration: value })}
            options={[
              { value: "submitted", label: "Submitted" },
              { value: "pending_verification", label: "Pending verification" },
              { value: "returned", label: "Returned for correction" },
              { value: "verified", label: "Verified" },
              { value: "exception", label: "Exception" },
            ]}
            placeholder="All statuses"
          />
          <SelectField
            label="Verification status"
            value={filters.verification}
            onChange={(value) => update({ verification: value })}
            options={[
              { value: "pending", label: "Pending verification" },
              { value: "under_review", label: "Under M&E review" },
              { value: "returned", label: "Returned for correction" },
              { value: "verified", label: "Verified" },
              { value: "exception", label: "Exception" },
            ]}
            placeholder="All verification"
          />
          <SelectField
            label="Assessment status"
            value={filters.assessment}
            onChange={(value) => update({ assessment: value })}
            options={[
              { value: "not_assigned", label: "Not assigned" },
              { value: "assigned", label: "Assigned" },
              { value: "completed", label: "Completed" },
              { value: "reviewed", label: "Reviewed" },
            ]}
            placeholder="All assessments"
          />
          <SelectField
            label="Data quality status"
            value={filters.quality}
            onChange={(value) => update({ quality: value })}
            options={[
              { value: "needs_correction", label: "Needs correction" },
              { value: "missing", label: "Missing information" },
              { value: "incorrect", label: "Incorrect information" },
              { value: "duplicate", label: "Duplicate suspected" },
              { value: "correction_pending", label: "Correction pending" },
              { value: "correction_completed", label: "Correction completed" },
              { value: "reverification", label: "Re-verification required" },
              { value: "verified", label: "Verified data" },
            ]}
            placeholder="All data quality"
          />
          <Field label="Registered from" type="date" value={filters.from} onChange={(value) => update({ from: value })} />
          <Field label="Registered to" type="date" value={filters.to} onChange={(value) => update({ to: value })} />
        </div>
      )}
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = "text" }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-8 w-full rounded-md border border-input bg-background px-2 text-[11.5px] focus:outline-none focus:ring-2 focus:ring-ring/30"
      />
    </label>
  );
}

function SelectField({ label, value, onChange, options, placeholder }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-8 w-full rounded-md border border-input bg-background px-2 text-[11.5px] focus:outline-none focus:ring-2 focus:ring-ring/30">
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