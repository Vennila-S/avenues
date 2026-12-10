import { useState } from "react";
import { toast } from "sonner";
import { Download, Eye, Lock, Save } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Btn, Chip, Field, Panel, inputCls, selectCls, textareaCls } from "@/components/counsellor/ui";
import { useSync } from "@/components/counsellor/SyncStatus";
import { addDaysISO, todayISO } from "@/lib/counsellor";
import { canDownloadCounsellingReport, downloadIndividualCounsellingReport } from "@/lib/counsellingReports";
import { hasRbacPermission } from "@/lib/rbac";
import { appendCounsellorAudit, syncRequestToStudentSession } from "@/lib/demoStoreOps";

const ATTENDANCE_OPTIONS = [
  { key: "present", label: "Present" },
  { key: "absent", label: "Absent" },
  { key: "excused", label: "Excused" },
];

export function SessionRecord({ request, followups, user, student, onSaved }) {
  const { online, saveDraft } = useSync();
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const alreadyCompleted = ["completed", "closed"].includes(request.status);
  const [record, setRecord] = useState({
    session_summary: request.session_summary || "",
    student_reflection: request.student_reflection || "",
    discussion_points: request.discussion_points || "",
    observations: request.observations || "",
    recommendations: request.recommendations || "",
    next_steps: request.next_steps || "",
    attendance: request.attendance || request.student_attendance || "",
    follow_up_required: Boolean(request.follow_up_required),
    next_follow_up: request.next_follow_up || addDaysISO(21),
    confidential_notes: request.confidential_notes || "",
  });

  const locked = !revealed;
  const canDownload = canDownloadCounsellingReport(user);

  async function update(patch, message) {
    setSaving(true);
    try {
      await base44.entities.CounsellingRequest.update(request.id, patch);
      syncRequestToStudentSession(request, patch);
      appendCounsellorAudit(
        user?.full_name || request.counsellor_name || "Career Counsellor",
        patch.escalation_flag ? "Escalated counselling case" : "Completed 1-on-1 counselling session",
        `${request.student_ref} (${request.request_ref})`,
        patch.escalation_flag
          ? `Referred to ${patch.escalation_target || "review"}`
          : `Attendance ${record.attendance || "recorded"} · Remarks saved to completed sessions & student profile`,
        {
          institution: request.institution,
          status: patch.status || "completed",
          student_ref: request.student_ref,
          student_name: request.student_name,
        },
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
    if (!record.attendance) {
      toast.error("Record attendance before submitting the session report");
      return;
    }
    if (!record.session_summary.trim()) {
      toast.error("Add session remarks / summary before submitting");
      return;
    }
    if (!online) {
      saveDraft(`session-${request.request_ref}`, `Counselling record · ${request.student_name}`, record);
      toast.success("Your draft has been saved on this device and is waiting to sync.");
      return;
    }
    if (record.confidential_notes !== (request.confidential_notes || "") && !hasRbacPermission("counsellor", "counselling_notes", "edit")) {
      toast.error("Editing confidential counselling notes is restricted in Super Admin RBAC.");
      return;
    }

    const reportSavedAt = new Date().toISOString();
    await update(
      {
        ...record,
        student_attendance: record.attendance,
        status: "completed",
        waiting_days: 0,
        report_saved_at: reportSavedAt,
        completed_on: todayISO(),
      },
      "Session report submitted — saved to completed sessions and student profile",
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
          attendance: record.attendance,
          student_attendance: record.attendance,
          permitted_summary: record.session_summary || linked.permitted_summary || "",
          student_reflection: record.student_reflection || "",
          discussion_points: record.discussion_points || linked.discussion_points || "",
          recommendations: record.recommendations || linked.recommendations || "",
          next_steps: record.next_steps || linked.next_steps || "",
          notes: record.observations || linked.notes || "",
          report_saved_at: reportSavedAt,
          completed_on: todayISO(),
        });
      }
      const students = await base44.entities.Student.list({ sort: "full_name", limit: 400 });
      const matched = (students || []).find(
        (row) => (row.student_ref || row.id) === request.student_ref || row.id === request.student_id,
      );
      if (matched?.id) {
        await base44.entities.Student.update(matched.id, {
          referral_status: "completed",
          journey_stage: "individual_completed",
        });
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

  async function handleDownload() {
    if (!canDownload) {
      toast.error("Downloading counselling reports is restricted for your role.");
      return;
    }
    setDownloading(true);
    try {
      const studentRecord = student || {
        full_name: request.student_name,
        student_ref: request.student_ref,
        school: request.institution,
        grade: request.grade,
        district: request.district,
      };
      await downloadIndividualCounsellingReport(studentRecord, {
        ...request,
        ...record,
        attendance: record.attendance || request.attendance,
      });
      toast.success("Individual session report downloaded");
    } catch (error: any) {
      toast.error(error?.message || "Could not generate the session report PDF");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Panel
        eyebrow="Session record"
        title={alreadyCompleted ? "Completed session report" : "Close individual session"}
        description={
          alreadyCompleted
            ? "Remarks and attendance are saved on this completed session, the student profile, and available to roles with report access."
            : "Add attendance and remarks, then submit. The report moves to Completed sessions and the student portal."
        }
        action={
          (alreadyCompleted || request.session_summary) && canDownload ? (
            <Btn variant="outline" onClick={handleDownload} disabled={downloading}>
              <Download className="h-3 w-3" aria-hidden="true" /> {downloading ? "Preparing…" : "Download report"}
            </Btn>
          ) : null
        }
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
          <Field label="Attendance *" hint="Required before the session can be closed.">
            <select
              value={record.attendance}
              onChange={(event) => setRecord({ ...record, attendance: event.target.value })}
              className={selectCls}
            >
              <option value="">Select attendance</option>
              {ATTENDANCE_OPTIONS.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Session summary / remarks *" hint="Permitted summary shared with the student profile.">
            <textarea
              value={record.session_summary}
              onChange={(event) => setRecord({ ...record, session_summary: event.target.value })}
              className={textareaCls}
              placeholder="What was covered and agreed in this session"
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
        <div className="mt-3 flex flex-wrap justify-end gap-1.5">
          {(alreadyCompleted || request.session_summary) && canDownload && (
            <Btn variant="outline" onClick={handleDownload} disabled={downloading}>
              <Download className="h-3 w-3" aria-hidden="true" /> Download report
            </Btn>
          )}
          <Btn onClick={saveRecord} disabled={saving}>
            <Save className="h-3 w-3" aria-hidden="true" />{" "}
            {saving ? "Submitting…" : alreadyCompleted ? "Update & re-save report" : "Submit session report"}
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

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        {followups.length} follow-up record(s) linked to this student. Submitted reports stay on the Completed tab, the
        student counselling profile, and any role with report download permission.
      </p>
    </div>
  );
}
