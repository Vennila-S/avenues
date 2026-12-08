import { useState } from "react";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Btn, Field, Panel, inputCls, selectCls, textareaCls } from "@/components/counsellor/ui";
import { PRIORITIES, REFERRAL_SOURCES, cohortShort, nextRef, todayISO } from "@/lib/counsellor";

export function NewRequestForm({ students, requests, user, onCreated }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    student_ref: "",
    referral_source: "student_request",
    presenting_concern: "",
    priority: "routine",
  });

  const eligibleStudents = students.filter(
    (student) =>
      student.registration_status === "verified" &&
      ["completed", "reviewed"].includes(student.assessment_status),
  );
  const selected = eligibleStudents.find((student) => (student.student_ref || student.id) === form.student_ref);

  async function submit() {
    if (!selected) {
      toast.error("Choose the student this request is for");
      return;
    }
    if (!form.presenting_concern.trim()) {
      toast.error("Record the presenting concern so the request can be reviewed");
      return;
    }
    setSaving(true);
    try {
      await base44.entities.CounsellingRequest.create({
        request_ref: nextRef("EKH-REQ", requests, "request_ref"),
        student_ref: selected.student_ref || selected.id,
        student_name: selected.full_name,
        institution: selected.school || "",
        cohort: selected.cohort,
        request_date: todayISO(),
        referral_source: form.referral_source,
        presenting_concern: form.presenting_concern,
        priority: form.priority,
        status: "requested",
        counsellor_email: user?.email || "",
        counsellor_name: user?.full_name || "Career counsellor",
        waiting_days: 0,
        escalation_flag: false,
        escalation_status: "none",
      });
      if (selected.id) {
        await base44.entities.Student.update(selected.id, { referral_status: "requested" });
      }
      toast.success("Counselling request logged");
      setForm({ student_ref: "", referral_source: "student_request", presenting_concern: "", priority: "routine" });
      setOpen(false);
      onCreated?.();
    } catch (error) {
      toast.error(error?.message || "The request could not be saved");
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-card px-4 py-2.5 text-left text-[11.5px] font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
      >
        <span className="inline-flex items-center gap-1.5">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Log a new counselling request or referral
        </span>
        <span className="text-[10px]">Only where a request, referral or identified need exists</span>
      </button>
    );
  }

  return (
    <Panel
      eyebrow="New request"
      title="Log a counselling request"
      description="Individual counselling is targeted and request-based. Record where the request came from and what the student needs."
      action={
        <Btn variant="ghost" onClick={() => setOpen(false)}>
          <X className="h-3 w-3" aria-hidden="true" /> Close
        </Btn>
      }
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Student" hint="Only M&E-verified students with completed assessments appear.">
          <select
            value={form.student_ref}
            onChange={(event) => setForm({ ...form, student_ref: event.target.value })}
            className={selectCls}
          >
            <option value="">Select an eligible student</option>
            {eligibleStudents.map((student) => (
              <option key={student.id} value={student.student_ref || student.id}>
                {student.full_name} · {student.student_ref} · {cohortShort(student.cohort)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Referral source">
          <select
            value={form.referral_source}
            onChange={(event) => setForm({ ...form, referral_source: event.target.value })}
            className={selectCls}
          >
            {REFERRAL_SOURCES.map((source) => (
              <option key={source.key} value={source.key}>
                {source.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Priority" hint="Routine career guidance is not a safeguarding emergency.">
          <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })} className={selectCls}>
            {PRIORITIES.map((priority) => (
              <option key={priority.key} value={priority.key}>
                {priority.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Institution" className="sm:col-span-1">
          <input value={selected?.school || ""} readOnly className={inputCls} placeholder="Set by the student record" />
        </Field>
        <Field label="Presenting concern" className="sm:col-span-2">
          <textarea
            value={form.presenting_concern}
            onChange={(event) => setForm({ ...form, presenting_concern: event.target.value })}
            placeholder="What the student or referrer has raised"
            className={textareaCls}
          />
        </Field>
      </div>
      <div className="mt-2 flex justify-end">
        <Btn onClick={submit} disabled={saving}>
          {saving ? "Saving…" : "Log request"}
        </Btn>
      </div>
    </Panel>
  );
}