import { useState } from "react";
import { toast } from "sonner";
import { Eye, Lock, Save, ShieldAlert } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Btn, Chip, Field, Panel, inputCls, selectCls, textareaCls } from "@/components/counsellor/ui";
import { useSync } from "@/components/counsellor/SyncStatus";
import { addDaysISO, nextRef, todayISO } from "@/lib/counsellor";
import { hasRbacPermission } from "@/lib/rbac";
import { appendCounsellorAudit, syncRequestToStudentSession } from "@/lib/demoStoreOps";

const ESCALATION_TARGETS = [
  { key: "programme_lead", label: "Counselling Programme Lead" },
  { key: "district_career_cell", label: "District Career Cell" },
  { key: "safeguarding", label: "Authorised safeguarding review" },
];

export function SessionRecord({ request, followups, user, onSaved }) {
  const { online, saveDraft } = useSync();
  const [saving, setSaving] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [record, setRecord] = useState({
    session_summary: request.session_summary || "",
    student_reflection: request.student_reflection || "",
    discussion_points: request.discussion_points || "",
    observations: request.observations || "",
    recommendations: request.recommendations || "",
    next_steps: request.next_steps || "",
    follow_up_required: Boolean(request.follow_up_required),
    next_follow_up: request.next_follow_up || addDaysISO(21),
    confidential_notes: request.confidential_notes || "",
  });
  const [escalation, setEscalation] = useState({
    escalation_target: request.escalation_target || "programme_lead",
    escalation_note: request.escalation_note || "",
  });

  const locked = !revealed;

  async function update(patch, message) {
    setSaving(true);
    try {
      await base44.entities.CounsellingRequest.update(request.id, patch);
      syncRequestToStudentSession(request, patch);
      appendCounsellorAudit(
        user?.full_name || request.counsellor_name || "Career Counsellor",
        patch.escalation_flag ? "Escalated counselling case" : "Saved 1-on-1 session notes",
        `${request.student_ref} (${request.request_ref})`,
        patch.escalation_flag
          ? `Referred to ${patch.escalation_target || "review"}`
          : "Synced summary, discussion points, recommendations & next steps to student portal (confidential notes private)",
        { institution: request.institution, status: patch.status || "completed" },
      );
      if (message) toast.success(message);
      onSaved?.();
    } catch (error) {
      toast.error(error?.message || "The counselling record could not be saved");
    } finally {
      setSaving(false);
    }
  }

  async function saveRecord() {
    if (!online) {
      saveDraft(`session-${request.request_ref}`, `Counselling record · ${request.student_name}`, record);
      toast.success("Your draft has been saved on this device and is waiting to sync.");
      return;
    }
    if (record.confidential_notes !== (request.confidential_notes || "") && !hasRbacPermission("counsellor", "counselling_notes", "edit")) {
      toast.error("Editing confidential counselling notes is restricted in Super Admin RBAC.");
      return;
    }
    await update(
      {
        ...record,
        status: "completed",
        waiting_days: 0,
      },
      "Counselling record saved",
    );

    try {
      const sessions = await base44.entities.Session.list({ sort: "-scheduled_for", limit: 200 });
      const linked = (sessions || []).find(
        (session) =>
          session.request_ref === request.request_ref ||
          (session.student_ref === request.student_ref && session.status === "scheduled"),
      );
      if (linked?.id) {
        await base44.entities.Session.update(linked.id, {
          status: "completed",
          permitted_summary: record.session_summary || linked.permitted_summary || "",
          discussion_points: record.discussion_points || linked.discussion_points || "",
          recommendations: record.recommendations || linked.recommendations || "",
          next_steps: record.next_steps || linked.next_steps || "",
          notes: record.observations || linked.notes || "",
        });
      }
      const students = await base44.entities.Student.list({ sort: "full_name", limit: 400 });
      const student = (students || []).find(
        (row) => (row.student_ref || row.id) === request.student_ref || row.id === request.student_id,
      );
      if (student?.id) {
        await base44.entities.Student.update(student.id, { referral_status: "completed" });
      }
    } catch {
      // Request record is the source of truth if session sync fails in demo mode.
    }

    if (record.follow_up_required) {
      try {
        await base44.entities.FollowUp.create({
          student_ref: request.student_ref,
          student_name: request.student_name,
          institution: request.institution,
          cohort: request.cohort,
          source: "individual_session",
          previous_reference: request.request_ref,
          title: record.next_steps || "Follow up on counselling session",
          objective: record.next_steps || "Follow up on the counselling session",
          counsellor_email: request.counsellor_email || user?.email,
          counsellor_name: request.counsellor_name || user?.full_name || "Career Counsellor",
          due_date: record.next_follow_up || addDaysISO(21),
          mode: request.mode || "in_person",
          status: "open",
          next_action: record.next_steps || "",
        });
        toast.success("Follow-up added to the mentorship and follow-up queue");
      } catch {
        toast.error("The session saved, but the follow-up could not be created");
      }
    }
  }

  async function escalate() {
    if (!escalation.escalation_note.trim()) {
      toast.error("Record the minimum information the receiving person needs");
      return;
    }
    if (record.confidential_notes !== (request.confidential_notes || "") && !hasRbacPermission("counsellor", "counselling_notes", "edit")) {
      toast.error("Editing confidential counselling notes is restricted in Super Admin RBAC.");
      return;
    }
    await update(
      {
        escalation_flag: true,
        escalation_target: escalation.escalation_target,
        escalation_note: escalation.escalation_note,
        escalated_on: new Date().toISOString(),
        escalation_status: "raised",
        priority: "urgent",
        status: "escalated",
      },
      "Case escalated for authorised review",
    );
  }

  return (
    <div className="space-y-4">
      <Panel
        eyebrow="Session record"
        title="Individual counselling record"
        description="A counselling summary for the student file. Confidential notes are held separately below."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Session objective" className="sm:col-span-2">
            <input
              value={request.objective || ""}
              readOnly
              className={`${inputCls} bg-secondary/40`}
              placeholder="Set when the appointment is scheduled"
            />
          </Field>
          <Field label="Student's presenting concern" className="sm:col-span-2">
            <p className="rounded-md border border-border bg-secondary/40 px-2.5 py-2 text-[11.5px] leading-relaxed">
              {request.presenting_concern || "No concern recorded"}
            </p>
          </Field>
          <Field label="Session summary">
            <textarea
              value={record.session_summary}
              onChange={(event) => setRecord({ ...record, session_summary: event.target.value })}
              className={textareaCls}
            />
          </Field>
          <Field label="Student reflection">
            <textarea
              value={record.student_reflection}
              onChange={(event) => setRecord({ ...record, student_reflection: event.target.value })}
              className={textareaCls}
            />
          </Field>
          <Field label="Key discussion points">
            <textarea
              value={record.discussion_points}
              onChange={(event) => setRecord({ ...record, discussion_points: event.target.value })}
              className={textareaCls}
            />
          </Field>
          <Field label="Counsellor observations">
            <textarea
              value={record.observations}
              onChange={(event) => setRecord({ ...record, observations: event.target.value })}
              className={textareaCls}
            />
          </Field>
          <Field label="Recommendations">
            <textarea
              value={record.recommendations}
              onChange={(event) => setRecord({ ...record, recommendations: event.target.value })}
              className={textareaCls}
            />
          </Field>
          <Field label="Next steps">
            <textarea
              value={record.next_steps}
              onChange={(event) => setRecord({ ...record, next_steps: event.target.value })}
              className={textareaCls}
            />
          </Field>
          <div className="flex flex-wrap items-end gap-3 sm:col-span-2">
            <label className="inline-flex items-center gap-1.5 text-[11.5px]">
              <input
                type="checkbox"
                checked={record.follow_up_required}
                onChange={(event) => setRecord({ ...record, follow_up_required: event.target.checked })}
                className="h-3.5 w-3.5 rounded border-input"
              />
              Follow-up required
            </label>
            {record.follow_up_required && (
              <label className="flex items-center gap-1.5 text-[11px]">
                Next follow-up
                <input
                  type="date"
                  value={record.next_follow_up}
                  onChange={(event) => setRecord({ ...record, next_follow_up: event.target.value })}
                  className={`${inputCls} h-8 w-[150px]`}
                />
              </label>
            )}
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Btn onClick={saveRecord} disabled={saving}>
            <Save className="h-3 w-3" aria-hidden="true" /> {saving ? "Saving…" : "Save counselling record"}
          </Btn>
        </div>
      </Panel>

      <Panel
        eyebrow="Restricted"
        title="Confidential counselling notes"
        description="CONFIDENTIAL – AUTHORISED COUNSELLOR / PROGRAMME LEAD ACCESS ONLY"
        action={
          <Chip tone={revealed ? "caution" : "neutral"}>
            <Lock className="h-2.5 w-2.5" aria-hidden="true" /> {revealed ? "Unlocked for this session" : "Locked"}
          </Chip>
        }
      >
        {locked ? (
          <div className="rounded-lg border border-dashed border-border px-3 py-4 text-center">
            <p className="text-[11.5px] font-medium">This information is confidential and is available only to authorised personnel.</p>
            <p className="mx-auto mt-1 max-w-md text-[10.5px] leading-relaxed text-muted-foreground">
              These notes never appear in student listings, group participant screens, institutional summaries or district
              dashboards.
            </p>
            <Btn
              variant="outline"
              className="mt-2.5"
              onClick={() => {
                if (!hasRbacPermission("counsellor", "counselling_notes", "view")) {
                  toast.error("Viewing confidential counselling notes is restricted in Super Admin RBAC.");
                  return;
                }
                setRevealed(true);
              }}
            >
              <Eye className="h-3 w-3" aria-hidden="true" /> Reveal restricted notes
            </Btn>
          </div>
        ) : (
          <div>
            <textarea
              value={record.confidential_notes}
              onChange={(event) => setRecord({ ...record, confidential_notes: event.target.value })}
              placeholder="Restricted counselling notes. Record only what is necessary for authorised continuity of care."
              className={`${textareaCls} min-h-[120px] border-amber-200 bg-amber-50/40`}
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] leading-snug text-muted-foreground">
                Access to restricted notes is recorded in the audit history.
              </p>
              <div className="flex gap-1.5">
                <Btn variant="outline" onClick={() => setRevealed(false)}>
                  Lock again
                </Btn>
                <Btn onClick={saveRecord} disabled={saving}>
                  Save notes
                </Btn>
              </div>
            </div>
          </div>
        )}
      </Panel>

      <Panel
        eyebrow="Safeguarding"
        title="Complex case escalation"
        description="A protected workflow, independent of ordinary career counselling. Only authorised roles see escalation detail."
      >
        {request.escalation_flag ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Chip tone="critical">Escalated</Chip>
              <Chip tone="info">
                {ESCALATION_TARGETS.find((target) => target.key === request.escalation_target)?.label || "Authorised review"}
              </Chip>
              <Chip tone="caution">{request.escalation_status || "raised"}</Chip>
            </div>
            <p className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] leading-relaxed text-rose-900">
              This case has been referred for authorised review. Access to related information is restricted.
            </p>
            {request.escalation_note && (
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Recorded for the receiving person: {request.escalation_note}
              </p>
            )}
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Refer to">
              <select
                value={escalation.escalation_target}
                onChange={(event) => setEscalation({ ...escalation, escalation_target: event.target.value })}
                className={selectCls}
              >
                {ESCALATION_TARGETS.map((target) => (
                  <option key={target.key} value={target.key}>
                    {target.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Minimum necessary information" className="sm:col-span-2">
              <textarea
                value={escalation.escalation_note}
                onChange={(event) => setEscalation({ ...escalation, escalation_note: event.target.value })}
                placeholder="Only what the receiving person needs to act. Do not copy the full counselling notes."
                className={textareaCls}
              />
            </Field>
            <div className="sm:col-span-2">
              <Btn variant="danger" onClick={escalate} disabled={saving}>
                <ShieldAlert className="h-3 w-3" aria-hidden="true" /> Escalate for authorised review
              </Btn>
              <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">
                Assessment scores are never used as a safeguarding diagnosis or risk determination.
              </p>
            </div>
          </div>
        )}
      </Panel>

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        {followups.length} follow-up record(s) linked to this student. A completed session does not close the student's
        counselling journey on its own.
      </p>
    </div>
  );
}