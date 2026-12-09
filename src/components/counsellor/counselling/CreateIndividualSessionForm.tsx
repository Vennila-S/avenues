"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarPlus, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { appendCounsellorAudit, notifyStudentFromPortal } from "@/lib/demoStoreOps";
import { Btn, Detail, Field, Panel, inputCls, selectCls, textareaCls } from "@/components/counsellor/ui";
import {
  PRIORITIES,
  STUDENT_REQUEST_SOURCE,
  addDaysISO,
  cohortShort,
  nextRef,
  todayISO,
} from "@/lib/counsellor";

const MODE_OPTIONS = [
  { key: "online", label: "Online" },
  { key: "in_person", label: "Offline (in person)" },
];

function normalizeSessionMode(mode: string) {
  if (mode === "online" || mode === "video") return "video";
  if (mode === "phone") return "phone";
  return "in_person";
}

/** Counsellor-initiated individual session: pick student, mode, venue if offline, then schedule. */
export function CreateIndividualSessionForm({
  students,
  requests,
  user,
  onCreated,
  open: openProp,
  onOpenChange,
}: {
  students: any[];
  requests: any[];
  user: any;
  onCreated?: (requestRef?: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const controlled = typeof openProp === "boolean";
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlled ? openProp : internalOpen;
  const setOpen = (next: boolean) => {
    if (!controlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    student_ref: "",
    presenting_concern: "",
    objective: "",
    priority: "routine",
    appointment_date: addDaysISO(3),
    start_time: "10:00",
    end_time: "10:45",
    mode: "",
    venue_or_link: "",
  });

  const eligibleStudents = useMemo(
    () =>
      students.filter(
        (student) =>
          student.registration_status === "verified" &&
          ["completed", "reviewed"].includes(student.assessment_status),
      ),
    [students],
  );

  const selected = eligibleStudents.find((student) => (student.student_ref || student.id) === form.student_ref);
  const isOffline = form.mode === "in_person";
  const isOnline = form.mode === "online";
  const ready = Boolean(
    selected &&
      form.presenting_concern.trim() &&
      form.appointment_date &&
      form.start_time &&
      form.mode &&
      (isOnline || form.venue_or_link.trim()),
  );

  function setField(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit() {
    if (!selected) {
      toast.error("Choose the student for this session");
      return;
    }
    if (!form.presenting_concern.trim()) {
      toast.error("Record what the student needs to discuss");
      return;
    }
    if (!form.mode) {
      toast.error("Choose whether the session is online or offline");
      return;
    }
    if (isOffline && !form.venue_or_link.trim()) {
      toast.error("Enter a venue for offline sessions");
      return;
    }
    if (!form.appointment_date || !form.start_time) {
      toast.error("Add a date and start time");
      return;
    }

    setSaving(true);
    try {
      const requestRef = nextRef("EKH-REQ", requests, "request_ref");
      const mode = normalizeSessionMode(form.mode);
      const focus = form.objective.trim() || form.presenting_concern.trim();
      const venue =
        form.mode === "online"
          ? form.venue_or_link.trim() || "Online"
          : form.venue_or_link.trim();

      await base44.entities.CounsellingRequest.create({
        request_ref: requestRef,
        student_ref: selected.student_ref || selected.id,
        student_id: selected.id,
        student_name: selected.full_name,
        student_email: selected.email || "",
        institution: selected.school || "",
        cohort: selected.cohort,
        request_date: todayISO(),
        referral_source: STUDENT_REQUEST_SOURCE,
        source: STUDENT_REQUEST_SOURCE,
        presenting_concern: form.presenting_concern.trim(),
        objective: focus,
        priority: form.priority,
        status: "scheduled",
        appointment_date: form.appointment_date,
        start_time: form.start_time,
        end_time: form.end_time,
        mode,
        venue_or_link: venue,
        counsellor_email: user?.email || "",
        counsellor_name: user?.full_name || "Career counsellor",
        waiting_days: 0,
        escalation_flag: false,
        escalation_status: "none",
        acknowledged_on: new Date().toISOString(),
      });

      await base44.entities.Session.create({
        student_id: selected.id,
        student_name: selected.full_name,
        student_email: selected.email || "",
        student_ref: selected.student_ref || selected.id,
        request_ref: requestRef,
        counsellor_email: user?.email || "",
        counsellor_name: user?.full_name || "Career counsellor",
        scheduled_for: `${form.appointment_date}T${form.start_time}:00.000Z`,
        mode,
        status: "scheduled",
        focus,
        notes: `Individual session created by counsellor · ${requestRef}`,
        venue_or_link: venue,
        session_ref: `SES-${String(requestRef).replace(/^EKH-REQ-|^REQ-/, "")}`,
      });

      if (selected.id) {
        await base44.entities.Student.update(selected.id, { referral_status: "scheduled" });
      }

      const stuRef = selected.student_ref || selected.id;
      notifyStudentFromPortal(
        stuRef,
        `1-on-1 Session Scheduled (${requestRef})`,
        `${user?.full_name || "Your counsellor"} scheduled a session for ${form.appointment_date} at ${form.start_time} (${mode === "video" ? "Online" : "In person"} · ${venue}).`,
        "counselling",
      );
      appendCounsellorAudit(
        user?.full_name || "Career counsellor",
        "Scheduled 1-on-1 counselling session",
        `${stuRef} (${requestRef})`,
        `${form.appointment_date} ${form.start_time} · ${mode} · ${venue}`,
        { district: selected.district, institution: selected.school, status: "scheduled" },
      );

      toast.success(`Individual session created · ${requestRef}`);
      setForm({
        student_ref: "",
        presenting_concern: "",
        objective: "",
        priority: "routine",
        appointment_date: addDaysISO(3),
        start_time: "10:00",
        end_time: "10:45",
        mode: "",
        venue_or_link: "",
      });
      setOpen(false);
      onCreated?.(requestRef);
    } catch (error: any) {
      toast.error(error?.message || "The individual session could not be created");
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <Btn onClick={() => setOpen(true)}>
        <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Create individual session
      </Btn>
    );
  }

  return (
    <Panel
      eyebrow="Counsellor-initiated"
      title="Create individual session"
      description="Pick a student from your caseload, choose online or offline, set the slot, and schedule the 1-on-1 session."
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
            onChange={(event) => setField("student_ref", event.target.value)}
            className={selectCls}
          >
            <option value="">Select a student</option>
            {eligibleStudents.map((student) => (
              <option key={student.id} value={student.student_ref || student.id}>
                {student.full_name} · {student.student_ref} · {cohortShort(student.cohort)}
              </option>
            ))}
          </select>
        </Field>
        <Detail label="Institution" value={selected?.school || "Set by the student record"} />
        <Field label="Priority" hint="Routine career guidance is not a safeguarding emergency.">
          <select value={form.priority} onChange={(event) => setField("priority", event.target.value)} className={selectCls}>
            {PRIORITIES.map((priority) => (
              <option key={priority.key} value={priority.key}>
                {priority.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Online or offline" hint="Offline sessions need a venue.">
          <select
            value={form.mode}
            onChange={(event) => {
              const mode = event.target.value;
              setForm((prev) => ({
                ...prev,
                mode,
                venue_or_link: mode === "online" ? "" : prev.venue_or_link,
              }));
            }}
            className={selectCls}
          >
            <option value="">Select online or offline</option>
            {MODE_OPTIONS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input
            type="date"
            value={form.appointment_date}
            onChange={(event) => setField("appointment_date", event.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Start time">
          <input
            type="time"
            value={form.start_time}
            onChange={(event) => setField("start_time", event.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="End time">
          <input
            type="time"
            value={form.end_time}
            onChange={(event) => setField("end_time", event.target.value)}
            className={inputCls}
          />
        </Field>
        {isOffline && (
          <Field label="Venue" hint="Required for offline sessions." className="sm:col-span-2">
            <input
              value={form.venue_or_link}
              onChange={(event) => setField("venue_or_link", event.target.value)}
              placeholder="Counselling room or hall"
              className={inputCls}
            />
          </Field>
        )}
        {isOnline && (
          <Field label="Meeting link (optional)" className="sm:col-span-2">
            <input
              value={form.venue_or_link}
              onChange={(event) => setField("venue_or_link", event.target.value)}
              placeholder="https://… or leave blank"
              className={inputCls}
            />
          </Field>
        )}
        <Field label="Presenting concern" className="sm:col-span-2" hint="What the student needs to discuss.">
          <textarea
            value={form.presenting_concern}
            onChange={(event) => setField("presenting_concern", event.target.value)}
            placeholder="What the student has raised or needs guidance on"
            className={textareaCls}
          />
        </Field>
        <Field label="Session objective (optional)" className="sm:col-span-2">
          <input
            value={form.objective}
            onChange={(event) => setField("objective", event.target.value)}
            placeholder="What this session should resolve or explore"
            className={inputCls}
          />
        </Field>
      </div>
      <div className="mt-3 flex justify-end">
        <Btn onClick={submit} disabled={saving || !ready}>
          <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
          {saving ? "Creating…" : "Create individual session"}
        </Btn>
      </div>
    </Panel>
  );
}
