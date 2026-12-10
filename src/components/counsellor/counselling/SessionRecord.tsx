"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ClipboardCheck, Download, Save } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Btn, Chip, Field, selectCls, textareaCls } from "@/components/counsellor/ui";
import { useSync } from "@/components/counsellor/SyncStatus";
import { addDaysISO, todayISO } from "@/lib/counsellor";
import { canDownloadCounsellingReport, downloadIndividualCounsellingReport } from "@/lib/counsellingReports";
import { appendCounsellorAudit, syncRequestToStudentSession } from "@/lib/demoStoreOps";

const ATTENDANCE_OPTIONS = [
  { key: "present", label: "Present" },
  { key: "absent", label: "Absent" },
  { key: "excused", label: "Excused" },
];

export function SessionRecord({ request, followups, user, student, onSaved, onCompleted }) {
  const { online, saveDraft } = useSync();
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const alreadyCompleted = ["completed", "closed"].includes(request.status);
  const [record, setRecord] = useState({
    session_summary: request.session_summary || "",
    attendance: request.attendance || request.student_attendance || "",
    follow_up_required: Boolean(request.follow_up_required),
    next_follow_up: request.next_follow_up || addDaysISO(21),
    confidential_notes: request.confidential_notes || "",
  });

  const canDownload = canDownloadCounsellingReport(user);

  async function update(patch, message) {
    setSaving(true);
    try {
      await base44.entities.CounsellingRequest.update(request.id, patch);
      syncRequestToStudentSession(request, patch);
      appendCounsellorAudit(
        user?.full_name || request.counsellor_name || "Career Counsellor",
        "Completed 1-on-1 counselling session",
        `${request.student_ref} (${request.request_ref})`,
        `Attendance ${record.attendance || "recorded"} · Remarks saved to student profile`,
        {
          institution: request.institution,
          status: patch.status || "completed",
          student_ref: request.student_ref,
          student_name: request.student_name,
        },
      );
      if (message) toast.success(message);
      onSaved?.();
      onCompleted?.();
    } catch (error) {
      toast.error(error?.message || "The counselling record could not be saved");
    } finally {
      setSaving(false);
    }
  }

  async function saveRecord() {
    if (!record.attendance) {
      toast.error("Mark attendance before submit");
      return;
    }
    if (!record.session_summary.trim()) {
      toast.error("Add short remarks before submit");
      return;
    }
    if (!online) {
      saveDraft(`session-${request.request_ref}`, `Counselling record · ${request.student_name}`, record);
      toast.success("Draft saved on this device");
      return;
    }

    const reportSavedAt = new Date().toISOString();
    await update(
      {
        session_summary: record.session_summary.trim(),
        attendance: record.attendance,
        student_attendance: record.attendance,
        follow_up_required: record.follow_up_required,
        next_follow_up: record.next_follow_up,
        confidential_notes: record.confidential_notes,
        status: "completed",
        waiting_days: 0,
        report_saved_at: reportSavedAt,
        completed_on: todayISO(),
      },
      alreadyCompleted ? "Session report updated" : "Session completed — report on student profile",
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
          permitted_summary: record.session_summary,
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
      // Request record remains source of truth.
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
          title: "Follow up on counselling session",
          objective: "Follow up on the counselling session",
          counsellor_email: request.counsellor_email || user?.email,
          counsellor_name: request.counsellor_name || user?.full_name || "Career Counsellor",
          due_date: record.next_follow_up || addDaysISO(21),
          mode: request.mode || "in_person",
          status: "open",
          next_action: "",
        });
      } catch {
        toast.error("Session saved, but follow-up could not be created");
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
    <div className="flex h-full w-full flex-col space-y-3 rounded-xl border border-border bg-card p-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-semibold text-foreground">
          {alreadyCompleted ? "Completed" : "Pending · complete session"}
        </p>
        {!alreadyCompleted && (
          <Chip tone="caution" dot>
            Pending
          </Chip>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Attendance *">
          <select
            value={record.attendance}
            onChange={(event) => setRecord({ ...record, attendance: event.target.value })}
            className={selectCls}
          >
            <option value="">Select</option>
            {ATTENDANCE_OPTIONS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Follow-up">
          <label className="flex h-9 items-center gap-2 text-[11.5px]">
            <input
              type="checkbox"
              checked={record.follow_up_required}
              onChange={(event) => setRecord({ ...record, follow_up_required: event.target.checked })}
              className="h-3.5 w-3.5 rounded border-input"
            />
            Required
            {record.follow_up_required && (
              <input
                type="date"
                value={record.next_follow_up}
                onChange={(event) => setRecord({ ...record, next_follow_up: event.target.value })}
                className="h-8 rounded-md border border-input bg-card px-2 text-[11px]"
              />
            )}
          </label>
        </Field>
      </div>

      <Field label="Remarks *">
        <textarea
          value={record.session_summary}
          onChange={(event) => setRecord({ ...record, session_summary: event.target.value })}
          className={`${textareaCls} min-h-[64px]`}
          rows={3}
          placeholder="Short session remarks"
        />
      </Field>

      <div className="mt-auto flex flex-wrap justify-end gap-1.5 border-t border-border pt-3">
        {(alreadyCompleted || request.session_summary) && canDownload && (
          <Btn variant="outline" onClick={handleDownload} disabled={downloading}>
            <Download className="h-3 w-3" aria-hidden="true" /> {downloading ? "…" : "PDF"}
          </Btn>
        )}
        <Btn onClick={saveRecord} disabled={saving}>
          {alreadyCompleted ? <Save className="h-3 w-3" aria-hidden="true" /> : <ClipboardCheck className="h-3 w-3" aria-hidden="true" />}
          {saving ? "Saving…" : alreadyCompleted ? "Save remarks" : "Mark complete"}
        </Btn>
      </div>
    </div>
  );
}
