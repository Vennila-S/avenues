import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { toast } from "sonner";
import { ChevronDown, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { appendCounsellorAudit, notifyStudentFromPortal } from "@/lib/demoStoreOps";
import { Btn, Chip, EmptyRow, Field, Panel, Segmented, inputCls, selectCls, textareaCls } from "@/components/counsellor/ui";
import { InsetList, InsetListItem } from "@/components/common/InsetList";
import { KpiFigure } from "@/components/common/KpiFigure";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import {
  addDaysISO,
  cohortShort,
  fmtDate,
  isBeforeToday,
  isToday,
  labelFor,
  toneFor,
  todayISO,
} from "@/lib/counsellor";

const FILTERS = [
  { key: "open", label: "Open" },
  { key: "awaiting", label: "Awaiting student / mentor" },
  { key: "closed", label: "Closed" },
];

const SOURCES = [
  { key: "group_session", label: "Group session" },
  { key: "individual_session", label: "Individual session" },
  { key: "pathway_plan", label: "Pathway plan" },
  { key: "mentorship", label: "Mentorship" },
  { key: "career_cell", label: "Career Cell" },
  { key: "institution", label: "Institution" },
];

function displayStatus(followup) {
  if (followup.status === "closed") return "closed";
  if (isBeforeToday(followup.due_date)) return "overdue";
  if (isToday(followup.due_date)) return "due";
  return followup.status || "open";
}

export function FollowUpBoard({ followups, students, user, onChanged }) {
  const [filter, setFilter] = useState("open");
  const [openId, setOpenId] = useState("");
  const [draft, setDraft] = useState({});
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    student_ref: "",
    source: "individual_session",
    objective: "",
    due_date: addDaysISO(14),
    mode: "in_person",
  });

  const counts = useMemo(
    () => ({
      open: followups.filter((item) => item.status !== "closed").length,
      due: followups.filter((item) => displayStatus(item) === "due").length,
      overdue: followups.filter((item) => displayStatus(item) === "overdue").length,
      awaiting: followups.filter((item) => ["awaiting_student", "awaiting_mentor"].includes(item.status)).length,
      closed: followups.filter((item) => item.status === "closed").length,
    }),
    [followups],
  );

  const visible = useMemo(() => {
    return followups
      .filter((item) => {
        if (filter === "closed") return item.status === "closed";
        if (filter === "awaiting") return ["awaiting_student", "awaiting_mentor"].includes(item.status);
        return item.status !== "closed";
      })
      .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
  }, [followups, filter]);

  function expand(followup) {
    if (openId === followup.id) {
      setOpenId("");
      return;
    }
    setOpenId(followup.id);
    setDraft({
      progress: followup.progress || "",
      student_feedback: followup.student_feedback || "",
      recommendation_status: followup.recommendation_status || "",
      observations: followup.observations || "",
      additional_guidance: Boolean(followup.additional_guidance),
      new_recommendation: followup.new_recommendation || "",
      next_action: followup.next_action || "",
      next_date: followup.next_date || addDaysISO(21),
      closure_reason: followup.closure_reason || "",
    });
  }

  async function save(followup, mode) {
    setSaving(true);
    try {
      if (mode === "close") {
        await base44.entities.FollowUp.update(followup.id, {
          ...draft,
          status: "closed",
          closed_on: todayISO(),
        });
        toast.success("Follow-up closed with the outcome recorded");
      } else {
        await base44.entities.FollowUp.update(followup.id, {
          ...draft,
          status: "open",
          due_date: draft.next_date || addDaysISO(21),
        });
        toast.success("Follow-up rescheduled");
      }
      setOpenId("");
      onChanged?.();
    } catch (error) {
      toast.error(error?.message || "The follow-up could not be saved");
    } finally {
      setSaving(false);
    }
  }

  async function create() {
    const student = students.find((row) => (row.student_ref || row.id) === form.student_ref);
    if (!student) {
      toast.error("Choose the student this follow-up is for");
      return;
    }
    if (!form.objective.trim()) {
      toast.error("Add a follow-up objective");
      return;
    }
    setSaving(true);
    try {
      await base44.entities.FollowUp.create({
        student_ref: student.student_ref || student.id,
        student_name: student.full_name,
        institution: student.school || "",
        cohort: student.cohort,
        source: form.source,
        objective: form.objective,
        counsellor_email: user?.email || "",
        counsellor_name: user?.full_name || "Career counsellor",
        due_date: form.due_date,
        mode: form.mode,
        status: isBeforeToday(form.due_date) ? "overdue" : "open",
        next_action: "",
      });
      if (student.id) {
        await base44.entities.Student.update(student.id, {
          follow_up_status: isBeforeToday(form.due_date) ? "overdue" : "open",
        });
      }
      const stuRef = student.student_ref || student.id;
      notifyStudentFromPortal(
        stuRef,
        "New Career Follow-Up Scheduled",
        `${user?.full_name || "Your counsellor"} scheduled a follow-up due ${form.due_date}: ${form.objective}`,
        "counselling",
      );
      appendCounsellorAudit(
        user?.full_name || "Career counsellor",
        "Created student follow-up",
        `${stuRef} (${student.full_name})`,
        `Due ${form.due_date} · ${form.mode} · ${form.objective}`,
        { district: student.district, institution: student.school, status: "open" },
      );
      toast.success("Follow-up added to the queue");
      setAdding(false);
      setForm({ student_ref: "", source: "individual_session", objective: "", due_date: addDaysISO(14), mode: "in_person" });
      onChanged?.();
    } catch (error) {
      toast.error(error?.message || "The follow-up could not be created");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="avenues-grid-kpi">
        {[
          { label: "Open follow-ups", value: counts.open, tone: "info" },
          { label: "Due today", value: counts.due, tone: "caution" },
          { label: "Overdue", value: counts.overdue, tone: counts.overdue > 0 ? "critical" : "neutral" },
          { label: "Awaiting response", value: counts.awaiting, tone: "violet" },
          { label: "Closed", value: counts.closed, tone: "positive" },
        ].map((item) => (
          <KpiFigure key={item.label} tone={item.tone} label={item.label} value={item.value} size="lg" />
        ))}
      </div>
      <PageRoleSummary>
        Follow-up board — add or close contacts, clear overdue and due-today items, and keep awaiting responses moving.
      </PageRoleSummary>

      <button
        type="button"
        onClick={() => setAdding((value) => !value)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-card px-4 py-2.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
      >
        <span className="inline-flex items-center gap-1.5">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add a follow-up
        </span>
        <span className="text-[10px]">Keep the next contact on the record</span>
      </button>

      {adding && (
        <Panel eyebrow="New follow-up" title="Schedule the next contact">
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Student">
              <select
                value={form.student_ref}
                onChange={(event) => setForm({ ...form, student_ref: event.target.value })}
                className={selectCls}
              >
                <option value="">Select a student</option>
                {students.map((student) => (
                  <option key={student.id} value={student.student_ref || student.id}>
                    {student.full_name} · {cohortShort(student.cohort)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Follow-up source">
              <select value={form.source} onChange={(event) => setForm({ ...form, source: event.target.value })} className={selectCls}>
                {SOURCES.map((source) => (
                  <option key={source.key} value={source.key}>
                    {source.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Objective" className="sm:col-span-2">
              <input
                value={form.objective}
                onChange={(event) => setForm({ ...form, objective: event.target.value })}
                placeholder="What should this follow-up confirm or move forward?"
                className={inputCls}
              />
            </Field>
            <Field label="Follow-up date">
              <input type="date" value={form.due_date} onChange={(event) => setForm({ ...form, due_date: event.target.value })} className={inputCls} />
            </Field>
            <Field label="Mode">
              <select value={form.mode} onChange={(event) => setForm({ ...form, mode: event.target.value })} className={selectCls}>
                <option value="in_person">In person</option>
                <option value="video">Video call</option>
                <option value="phone">Phone</option>
              </select>
            </Field>
          </div>
          <div className="mt-2 flex justify-end gap-1.5">
            <Btn variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Btn>
            <Btn onClick={create} disabled={saving}>
              Add follow-up
            </Btn>
          </div>
        </Panel>
      )}

      <Panel eyebrow="Queue" title="Follow-up queue" action={<Segmented options={FILTERS} value={filter} onChange={setFilter} />}>
        {visible.length === 0 ? (
          <EmptyRow title="No follow-ups are currently due" description="Nothing is waiting in this view. Closed follow-ups stay on the student's record." />
        ) : (
          <InsetList className="max-h-[32rem] overflow-y-auto">
            {visible.map((followup) => {
              const status = displayStatus(followup);
              const isOpen = openId === followup.id;
              return (
                <InsetListItem key={followup.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-[#4A2410]">
                        {followup.student_name}
                        <span className="ml-1.5 text-[9.5px] font-medium text-muted-foreground">{followup.student_ref}</span>
                      </p>
                      <p className="truncate text-[10.5px] text-muted-foreground">{followup.objective || "Follow-up"}</p>
                      <p className="mt-0.5 text-[9.5px] text-muted-foreground">
                        {followup.institution} · due {fmtDate(followup.due_date)} · {labelFor(followup.source)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Chip tone={toneFor(status)} dot>
                        {labelFor(status)}
                      </Chip>
                      {followup.status !== "closed" && (
                        <button
                          type="button"
                          onClick={() => expand(followup)}
                          aria-expanded={isOpen}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#B35D2D]/40 bg-[#FFF8F0] px-2 py-1 text-[10.5px] font-semibold text-[#4A2410] hover:border-[#B35D2D]"
                        >
                          Record outcome
                          <ChevronDown className={`h-3 w-3 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-2 grid gap-2 rounded-xl border border-[#B35D2D]/30 bg-[#FFF1E1]/60 p-2.5 sm:grid-cols-2">
                      <Field label="Student progress">
                        <textarea value={draft.progress} onChange={(event) => setDraft({ ...draft, progress: event.target.value })} className={textareaCls} />
                      </Field>
                      <Field label="Student feedback">
                        <textarea
                          value={draft.student_feedback}
                          onChange={(event) => setDraft({ ...draft, student_feedback: event.target.value })}
                          className={textareaCls}
                        />
                      </Field>
                      <Field label="Previous recommendation status">
                        <input
                          value={draft.recommendation_status}
                          onChange={(event) => setDraft({ ...draft, recommendation_status: event.target.value })}
                          className={inputCls}
                          placeholder="Followed / partly followed / not yet"
                        />
                      </Field>
                      <Field label="New observations">
                        <input value={draft.observations} onChange={(event) => setDraft({ ...draft, observations: event.target.value })} className={inputCls} />
                      </Field>
                      <Field label="New recommendation" className="sm:col-span-2">
                        <input
                          value={draft.new_recommendation}
                          onChange={(event) => setDraft({ ...draft, new_recommendation: event.target.value })}
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Next action">
                        <input value={draft.next_action} onChange={(event) => setDraft({ ...draft, next_action: event.target.value })} className={inputCls} />
                      </Field>
                      <Field label="Next follow-up date">
                        <input type="date" value={draft.next_date} onChange={(event) => setDraft({ ...draft, next_date: event.target.value })} className={inputCls} />
                      </Field>
                      <Field label="Closure reason" className="sm:col-span-2" hint="Closing a follow-up does not close the student's whole counselling journey.">
                        <input
                          value={draft.closure_reason}
                          onChange={(event) => setDraft({ ...draft, closure_reason: event.target.value })}
                          className={inputCls}
                        />
                      </Field>
                      <label className="inline-flex items-center gap-1.5 text-[11px] sm:col-span-2">
                        <input
                          type="checkbox"
                          checked={draft.additional_guidance}
                          onChange={(event) => setDraft({ ...draft, additional_guidance: event.target.checked })}
                          className="h-3.5 w-3.5 rounded border-input"
                        />
                        Additional guidance required
                      </label>
                      <div className="flex flex-wrap gap-1.5 sm:col-span-2">
                        <Btn variant="outline" onClick={() => save(followup, "reschedule")} disabled={saving}>
                          Reschedule
                        </Btn>
                        <Btn onClick={() => save(followup, "close")} disabled={saving}>
                          Save with outcome
                        </Btn>
                        <Link
                          to="/counsellor/students/$studentRef"
                          params={{ studentRef: followup.student_ref }}
                          className="inline-flex items-center rounded-md border border-border px-2.5 py-1.5 text-[11.5px] font-medium text-muted-foreground hover:text-foreground"
                        >
                          Open student
                        </Link>
                      </div>
                    </div>
                  )}
                </InsetListItem>
              );
            })}
          </InsetList>
        )}
      </Panel>
    </div>
  );
}