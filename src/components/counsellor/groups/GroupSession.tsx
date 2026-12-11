"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { toast } from "sonner";
import { CalendarPlus, ClipboardCheck, Download, Save } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Btn, Chip, Field, textareaCls } from "@/components/counsellor/ui";
import { useSync } from "@/components/counsellor/SyncStatus";
import { downloadGroupSessionReport } from "@/lib/groupSessionPdf";
import { exportGroupSessionSummary, type ExportFormat } from "@/lib/counsellorReportExports";
import { cohortShort, journeyIndex, todayISO } from "@/lib/counsellor";
import { appendCounsellorAudit, notifyStudentFromPortal } from "@/lib/demoStoreOps";
import { hasRbacPermission } from "@/lib/rbac";
import { cn } from "@/lib/utils";

const ATTENDANCE_OPTIONS = [
  { key: "present", label: "P", tone: "positive" },
  { key: "absent", label: "A", tone: "critical" },
  { key: "excused", label: "E", tone: "caution" },
  { key: "not_confirmed", label: "?", tone: "neutral" },
];

function blankOutcome() {
  return {
    participation_notes: "",
    questions_raised: "",
    observations: "",
    exploration_required: false,
    referral_required: false,
    follow_up_required: false,
  };
}

export function GroupSession({ group, students, participants, onSaved, onCompleted }) {
  const { online, saveDraft } = useSync();
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const completed = group.status === "completed";

  const members = useMemo(() => {
    const byRef = Object.fromEntries(students.map((student) => [student.student_ref || student.id, student]));
    return (group.member_refs || []).map((ref) => byRef[ref] || { id: ref, student_ref: ref, full_name: "Student record" });
  }, [students, group.member_refs]);

  const [attendance, setAttendance] = useState(() => {
    const initial = {};
    (group.member_refs || []).forEach((ref) => {
      initial[ref] = (group.present_refs || []).includes(ref)
        ? "present"
        : (group.absent_refs || []).includes(ref)
          ? "absent"
          : (group.excused_refs || []).includes(ref)
            ? "excused"
            : "not_confirmed";
    });
    return initial;
  });

  const [outcomes, setOutcomes] = useState(() => {
    const initial = {};
    participants.forEach((participant) => {
      initial[participant.student_ref] = {
        participation_notes: participant.participation_notes || "",
        questions_raised: participant.questions_raised || "",
        observations: participant.observations || "",
        exploration_required: Boolean(participant.exploration_required),
        referral_required: Boolean(participant.referral_required),
        follow_up_required: Boolean(participant.follow_up_required),
      };
    });
    return initial;
  });

  const [remarks, setRemarks] = useState(group.group_notes || group.common_discussion || "");

  const outcomeFor = (ref) => outcomes[ref] || blankOutcome();

  const counts = useMemo(() => {
    const values = Object.values(attendance);
    return {
      present: values.filter((value) => value === "present").length,
      absent: values.filter((value) => value === "absent").length,
      excused: values.filter((value) => value === "excused").length,
      unconfirmed: values.filter((value) => value === "not_confirmed").length,
    };
  }, [attendance]);

  function buildRoster() {
    return members.map((student) => {
      const ref = student.student_ref || student.id;
      const participant = participants.find((row) => row.student_ref === ref);
      const outcome = outcomeFor(ref);
      return {
        id: participant?.id || ref,
        student_ref: ref,
        student_name: student.full_name || participant?.student_name || "Student",
        class_year: student.grade || participant?.class_year || "",
        attendance: attendance[ref] || participant?.attendance || "not_confirmed",
        participation_notes: outcome.participation_notes || participant?.participation_notes || "",
        questions_raised: outcome.questions_raised || participant?.questions_raised || "",
        exploration_required: outcome.exploration_required,
        referral_required: outcome.referral_required,
        follow_up_required: outcome.follow_up_required,
      };
    });
  }

  function sessionPayload() {
    return {
      ...group,
      group_notes: remarks,
      common_discussion: remarks || group.common_discussion,
      topics: group.topics,
      themes: group.themes,
      feedback: group.feedback,
      recommendations: group.recommendations,
      next_steps: group.next_steps,
    };
  }

  async function downloadReport(format: ExportFormat = "pdf") {
    if (downloading) return;
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    setDownloading(true);
    try {
      const roster = buildRoster();
      if (format === "pdf") {
        const filename = await downloadGroupSessionReport(sessionPayload(), roster);
        toast.success(`Downloaded ${filename}`);
      } else {
        await exportGroupSessionSummary({ group: sessionPayload(), participants: roster, format });
        toast.success(`Downloaded group session ${format.toUpperCase()}`);
      }
    } catch (error) {
      console.error(error);
      toast.error("Could not generate the group session report");
    } finally {
      setDownloading(false);
    }
  }

  async function persist() {
    if (!remarks.trim()) {
      toast.error("Add brief remarks before submitting");
      throw new Error("Remarks required");
    }
    if (counts.unconfirmed > 0) {
      toast.error("Mark attendance for every student before submit");
      throw new Error("Attendance incomplete");
    }

    const refs = group.member_refs || [];
    const present = refs.filter((ref) => attendance[ref] === "present");
    const absent = refs.filter((ref) => attendance[ref] === "absent");
    const excused = refs.filter((ref) => attendance[ref] === "excused");
    const rate = refs.length ? Math.round((present.length / refs.length) * 100) : 0;

    await base44.entities.CounsellingGroup.update(group.id, {
      group_notes: remarks.trim(),
      common_discussion: remarks.trim(),
      present_refs: present,
      absent_refs: absent,
      excused_refs: excused,
      attendance_rate: rate,
      documentation_status: "submitted",
      status: "completed",
      completed_on: group.completed_on || todayISO(),
    });

    await Promise.all(
      members.map(async (student) => {
        const ref = student.student_ref || student.id;
        const existing = participants.find((participant) => participant.student_ref === ref);
        const payload = {
          group_ref: group.group_ref,
          student_ref: ref,
          student_name: student.full_name,
          institution: student.school || group.institution,
          class_year: student.grade,
          attendance: attendance[ref],
          ...outcomeFor(ref),
        };
        if (existing) {
          await base44.entities.GroupParticipant.update(existing.id, payload);
        } else {
          await base44.entities.GroupParticipant.create(payload);
        }

        if (student.id && student.id !== ref) {
          await base44.entities.Student.update(student.id, {
            group_status: "completed",
            journey_stage:
              journeyIndex(student.journey_stage) < journeyIndex("group_completed")
                ? "group_completed"
                : student.journey_stage,
            last_activity: new Date().toISOString(),
          });
        }

        if (attendance[ref] === "present" || remarks.trim()) {
          notifyStudentFromPortal(
            ref,
            `Group Session Summary Available (${group.group_ref})`,
            `${group.name}: Session report is ready in your Counselling history.`,
            "counselling",
          );
        }
      }),
    );

    appendCounsellorAudit(
      group.counsellor_name || "Career Counsellor",
      "Completed group counselling session",
      `${group.group_ref} (${group.name})`,
      `Attendance: ${present.length}/${refs.length} present · Report saved to student profiles`,
      { district: group.district, institution: group.institution, status: "completed" },
    );
    onSaved?.();
    toast.success("Session completed — report updated on student profiles");
    if (!completed) onCompleted?.();
  }

  async function save() {
    setSaving(true);
    try {
      if (!online) {
        saveDraft(`group-session-${group.group_ref}`, `Session record · ${group.name}`, { attendance, outcomes, remarks });
        toast.success("Draft saved on this device");
        return;
      }
      await persist();
    } catch (error: any) {
      if (error?.message === "Remarks required" || error?.message === "Attendance incomplete") return;
      saveDraft(`group-session-${group.group_ref}`, `Session record · ${group.name}`, { attendance, outcomes, remarks }, persist);
      toast.error(error?.message || "Could not sync — draft held on this device");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
      {(group.objective || group.purpose) && (
        <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-2.5">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-sky-900/75">Objective</p>
          <p className="mt-1 text-[12px] font-medium leading-snug">{group.objective || group.purpose}</p>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 text-[10.5px]">
        <Chip tone="ember" className="text-[10px]">
          {members.length} students
        </Chip>
        <Chip tone="positive" className="text-[10px]">
          {counts.present} present
        </Chip>
        <Chip tone="critical" className="text-[10px]">
          {counts.absent} absent
        </Chip>
        <Chip tone="caution" className="text-[10px]">
          {counts.unconfirmed} pending
        </Chip>
      </div>

      <div>
        <p className="mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Attendance</p>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {members.map((student) => {
            const ref = student.student_ref || student.id;
            return (
              <li
                key={ref}
                className="flex h-full min-h-[4.25rem] items-center justify-between gap-2 rounded-xl border border-border/80 bg-secondary/20 px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium">{student.full_name || student.student_name}</p>
                  <p className="truncate text-[10.5px] text-muted-foreground">
                    {ref} · {student.grade || student.class_year || cohortShort(group.cohort)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {ATTENDANCE_OPTIONS.map((option) => {
                    const active = attendance[ref] === option.key;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        title={option.key}
                        aria-pressed={active}
                        onClick={() => setAttendance({ ...attendance, [ref]: option.key })}
                        className={cn(
                          "h-8 w-8 rounded-md border text-[11px] font-bold",
                          active
                            ? option.tone === "positive"
                              ? "border-emerald-400 bg-emerald-100 text-emerald-800"
                              : option.tone === "critical"
                                ? "border-rose-400 bg-rose-100 text-rose-800"
                                : option.tone === "caution"
                                  ? "border-amber-400 bg-amber-100 text-amber-900"
                                  : "border-border bg-secondary"
                            : "border-border/70 text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-1.5 text-[10px] text-muted-foreground">P present · A absent · E excused · ? not marked</p>
      </div>

      <Field label="Remarks *" hint="Saved to the group session report on each student profile.">
        <textarea
          value={remarks}
          onChange={(event) => setRemarks(event.target.value)}
          className={textareaCls}
          rows={3}
          placeholder="Short session remarks"
        />
      </Field>

      <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          <Link
            to="/counsellor/sessions/schedule"
            search={{ fromGroup: group.group_ref || group.id }}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-[11px] font-medium hover:border-primary/50 hover:text-primary"
          >
            <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> New session (same group)
          </Link>
          <Link
            to="/counsellor/sessions/schedule"
            search={{ fromGroup: group.group_ref || group.id, edit: "1" }}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-[11px] font-medium hover:border-primary/50 hover:text-primary"
          >
            Edit students
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
          {completed && (
            <Btn variant="outline" onClick={() => downloadReport("pdf")} disabled={downloading}>
              <Download className="h-3 w-3" aria-hidden="true" />
              {downloading ? "…" : "PDF"}
            </Btn>
          )}
          <Btn onClick={save} disabled={saving} className="min-h-10 px-4 text-[12.5px]">
            {completed ? <Save className="h-3.5 w-3.5" aria-hidden="true" /> : <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />}
            {saving ? "Saving…" : completed ? "Save remarks" : "Mark complete & submit"}
          </Btn>
        </div>
      </div>
    </div>
  );
}
