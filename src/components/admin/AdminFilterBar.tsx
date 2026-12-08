import { useState } from "react";
import { ChevronDown, Filter, RotateCcw } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";

export function AdminFilterBar({ children }) {
  const { dataset, filters, update, clear } = useAdmin();
  const [expanded, setExpanded] = useState(false);
  const active = Object.entries(filters).filter(([key, value]) => value && key !== "search").length;

  const scopedInstitutions = (dataset?.options.institutions || []).filter((item) => {
    if (filters.district && item.district !== filters.district) return false;
    if (filters.block && item.block !== filters.block) return false;
    return true;
  });

  const districtOptions = (dataset?.options.districts || []).map((value) => ({ value, label: value }));
  const blockOptions = [
    ...new Set(
      (dataset?.options.institutions || [])
        .filter((item) => !filters.district || item.district === filters.district)
        .map((item) => item.block)
        .filter(Boolean),
    ),
  ]
    .sort()
    .map((value) => ({ value, label: value }));
  const institutionOptions = scopedInstitutions.map((item) => ({ value: item.name, label: item.name }));

  return (
    <div className="avenues-surface overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
        <div className="relative min-w-[190px] flex-1">
          <input
            value={filters.search}
            onChange={(event) => update({ search: event.target.value })}
            placeholder="Search name, reference, institution, district or block"
            aria-label="Search student records"
            className="h-8 w-full rounded-lg border border-input/90 bg-background px-2.5 text-[11.5px] shadow-[var(--surface-shadow-sm)] transition-[border-color,box-shadow] duration-200 focus:outline-none focus:ring-2 focus:ring-ring/25 focus:border-primary/40"
          />
        </div>
        <label className="block min-w-[160px]">
          <span className="sr-only">District</span>
          <select
            value={filters.district}
            onChange={(event) => update({ district: event.target.value })}
            aria-label="District"
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-[11.5px] focus:outline-none focus:ring-2 focus:ring-ring/30"
          >
            <option value="">All districts</option>
            {districtOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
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
        {children}
      </div>

      {expanded && (
        <div className="grid gap-2 border-t border-border/70 px-3 py-3 sm:grid-cols-3 lg:grid-cols-4">
          <Field label="Student reference" value={filters.ref} onChange={(value) => update({ ref: value })} placeholder="EKH-2026-…" />
          <Field label="Student name" value={filters.name} onChange={(value) => update({ name: value })} placeholder="Name contains" />
          <SelectField
            label="District"
            value={filters.district}
            onChange={(value) => update({ district: value })}
            options={districtOptions}
            placeholder="All districts"
          />
          <SelectField
            label="Block"
            value={filters.block}
            onChange={(value) => update({ block: value })}
            options={blockOptions}
            placeholder="All blocks"
          />
          <SelectField
            label="Institution"
            value={filters.institution}
            onChange={(value) => update({ institution: value })}
            options={institutionOptions}
            placeholder="All institutions"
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
            label="Gender"
            value={filters.gender}
            onChange={(value) => update({ gender: value })}
            options={[
              { value: "female", label: "Female" },
              { value: "male", label: "Male" },
              { value: "other", label: "Other" },
              { value: "not_recorded", label: "Not recorded" },
            ]}
            placeholder="All genders"
          />
          <SelectField
            label="Age group"
            value={filters.ageGroup}
            onChange={(value) => update({ ageGroup: value })}
            options={(dataset?.options.ageGroups || []).map((value) => ({ value, label: value }))}
            placeholder="All age groups"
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