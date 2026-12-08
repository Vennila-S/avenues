import { useMemo, useState } from "react";
import { useServerFn } from "@/lib/useServerFn";
import { AlertTriangle, Loader2 } from "lucide-react";
import { saveStudentCorrection } from "@/lib/admin-fns";
import { useAdmin } from "@/components/admin/AdminProvider";
import { btn } from "@/components/client/ui";
import { CATEGORY_LABEL, COHORT_LABEL, GENDER_LABEL } from "@/lib/admin-model";

const inputCls =
  "h-8 w-full rounded-md border border-input bg-background px-2 text-[11.5px] focus:outline-none focus:ring-2 focus:ring-ring/30";
const labelCls = "mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground";

const FIELDS = [
  { key: "full_name", label: "Student name", type: "text" },
  { key: "school", label: "Institution", type: "institution" },
  { key: "block", label: "Block", type: "block" },
  { key: "grade", label: "Class / year", type: "text" },
  { key: "cohort", label: "Cohort", type: "select", options: Object.entries(COHORT_LABEL).map(([value, label]) => ({ value, label })) },
  { key: "gender", label: "Gender", type: "select", options: Object.entries(GENDER_LABEL).map(([value, label]) => ({ value, label })) },
  {
    key: "institution_category",
    label: "Institution category",
    type: "select",
    options: Object.entries(CATEGORY_LABEL).map(([value, label]) => ({ value, label })),
  },
  { key: "date_of_birth", label: "Date of birth", type: "date" },
  { key: "phone", label: "Phone", type: "text" },
];

const originalOf = (student) => ({
  full_name: student.name || "",
  school: student.institution || "",
  block: student.block || "",
  grade: student.grade || "",
  cohort: student.cohort || "",
  gender: student.gender || "",
  institution_category: student.category || "",
  date_of_birth: student.dob || "",
  phone: student.phone || "",
});

export function CorrectionForm({ student, onSaved }) {
  const { dataset, refresh } = useAdmin();
  const save = useServerFn(saveStudentCorrection);
  const [values, setValues] = useState(() => originalOf(student));
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);

  const institutions = dataset.options.institutions;
  const blocks = useMemo(() => [...new Set(institutions.map((item) => item.block).filter(Boolean))].sort(), [institutions]);

  const changed = useMemo(() => {
    const original = originalOf(student);
    return FIELDS.filter(
      (field) => String(values[field.key] ?? "").trim() !== String(original[field.key] ?? "").trim(),
    ).map((field) => ({ ...field, previous: original[field.key], next: values[field.key] }));
  }, [values, student]);

  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!changed.length) {
      setError("No changes have been made yet. Edit a field to continue.");
      return;
    }
    if (reason.trim().length < 5) {
      setError("Enter a correction reason of at least 5 characters.");
      return;
    }
    setSaving(true);
    try {
      const result = await save({
        data: {
          studentId: student.id,
          reason: reason.trim(),
          changes: Object.fromEntries(changed.map((change) => [change.key, String(values[change.key] ?? "")])),
        },
      });
      setDone(result);
      setReason("");
      await refresh();
      if (onSaved) onSaved(result);
    } catch (err) {
      setError(err?.message || "The correction could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className="space-y-3">
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[11.5px] text-emerald-900">
          Student record updated successfully. The changes have been recorded in the modification history.
        </div>
        {done.reverification && (
          <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11.5px] text-amber-900">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p>This correction affects previously verified information. The record has been flagged for M&E review.</p>
          </div>
        )}
        <div className="rounded-lg border border-border bg-card">
          <p className="border-b border-border/70 px-3 py-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Saved changes · {done.group}
          </p>
          <ul className="divide-y divide-border/60">
            {done.changes.map((change) => (
              <li key={change.field} className="px-3 py-2 text-[11px]">
                <span className="font-medium">{change.label}:</span>{" "}
                <span className="text-muted-foreground line-through">{change.previous || "blank"}</span> →{" "}
                <span className="font-medium">{change.next || "blank"}</span>
              </li>
            ))}
          </ul>
        </div>
        <button type="button" onClick={() => setDone(null)} className={btn.outline}>
          Make another correction
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="rounded-md border border-border bg-secondary/50 px-2.5 py-1.5 text-[10.5px] leading-snug text-muted-foreground">
        Correct permitted student information only. Duplicate references, new institutions and master data cannot be created here.
      </p>

      <div className="grid gap-2 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <label key={field.key} className="block min-w-0">
            <span className={labelCls}>{field.label}</span>
            {field.type === "institution" ? (
              <select
                value={values.school}
                onChange={(event) => {
                  const match = institutions.find((item) => item.name === event.target.value);
                  setValues((current) => ({
                    ...current,
                    school: event.target.value,
                    block: match?.block || current.block,
                    institution_category: match?.category || current.institution_category,
                  }));
                }}
                className={inputCls}
              >
                <option value="">Select an authorised institution</option>
                {institutions.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            ) : field.type === "block" ? (
              <select value={values.block} onChange={(event) => set("block", event.target.value)} className={inputCls}>
                <option value="">Select a block</option>
                {blocks.map((block) => (
                  <option key={block} value={block}>
                    {block}
                  </option>
                ))}
              </select>
            ) : field.type === "select" ? (
              <select value={values[field.key]} onChange={(event) => set(field.key, event.target.value)} className={inputCls}>
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={field.type}
                value={values[field.key]}
                onChange={(event) => set(field.key, event.target.value)}
                className={inputCls}
              />
            )}
          </label>
        ))}
      </div>

      <label className="block">
        <span className={labelCls}>Correction reason (required)</span>
        <textarea
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="For example: Spelling corrected against the updated institutional register."
          className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-[11.5px] focus:outline-none focus:ring-2 focus:ring-ring/30"
        />
      </label>

      <div className="rounded-lg border border-border bg-secondary/40">
        <p className="border-b border-border/70 px-3 py-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Before / after comparison
        </p>
        {changed.length === 0 ? (
          <p className="px-3 py-2.5 text-[11px] text-muted-foreground">Edit a field above to see the comparison.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {changed.map((change) => (
              <li key={change.key} className="px-3 py-2 text-[11px]">
                <p className="font-medium">{change.label}</p>
                <p className="mt-0.5 text-muted-foreground">
                  Previous: <span className="line-through">{change.previous || "blank"}</span> · Corrected:{" "}
                  <span className="font-medium text-foreground">{change.next || "blank"}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
        {reason.trim().length >= 5 && (
          <p className="border-t border-border px-3 py-2 text-[10.5px] text-muted-foreground">Correction reason: {reason.trim()}</p>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-800">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={saving} className={btn.primary}>
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
          {saving ? "Saving…" : "Save correction"}
        </button>
        <span className="text-[10px] leading-snug text-muted-foreground">
          Changes to verified eligibility information are flagged for M&E re-review.
        </span>
      </div>
    </form>
  );
}