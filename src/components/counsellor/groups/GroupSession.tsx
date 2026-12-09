import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { toast } from "sonner";
import { ChevronDown, ClipboardCheck, Download, Save } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Btn, Chip, Field, Panel, inputCls, textareaCls } from "@/components/counsellor/ui";
import { useSync } from "@/components/counsellor/SyncStatus";
import { downloadGroupSessionReport } from "@/lib/groupSessionPdf";
import { exportGroupSessionSummary, type ExportFormat } from "@/lib/counsellorReportExports";
import { cohortShort, fmtDate, journeyIndex, todayISO } from "@/lib/counsellor";
import { appendCounsellorAudit, notifyStudentFromPortal } from "@/lib/demoStoreOps";
import { hasRbacPermission } from "@/lib/rbac";

const ATTENDANCE_OPTIONS = [
  { key: "present", label: "Present", tone: "positive" },
  { key: "absent", label: "Absent", tone: "critical" },
  { key: "excused", label: "Excused", tone: "caution" },
  { key: "not_confirmed", label: "Not confirmed", tone: "neutral" },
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

export function GroupSession({ group, students, participants, requests, onSaved }) {
  const { online, saveDraft } = useSync();
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [expanded, setExpanded] = useState("");
  const [showLogger, setShowLogger] = useState(group.status !== "completed");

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

  const [logger, setLogger] = useState({
    topics: group.topics || "",
    themes: group.themes || "",
    common_discussion: group.common_discussion || "",
    group_notes: group.group_notes || "",
    feedback: group.feedback || "",
    recommendations: group.recommendations || "",
    next_steps: group.next_steps || "",
  });

  const outcomeFor = (ref) => outcomes[ref] || blankOutcome();
  const setOutcome = (ref, patch) => setOutcomes((prev) => ({ ...prev, [ref]: { ...outcomeFor(ref), ...patch } }));

  const counts = useMemo(() => {
    const values = Object.values(attendance);
    return {
      present: values.filter((value) => value === "present").length,
      absent: values.filter((value) => value === "absent").length,
      excused: values.filter((value) => value === "excused").length,
      unconfirmed: values.filter((value) => value === "not_confirmed").length,
    };
  }, [attendance]);

  const flagged = useMemo(
    () => Object.entries(outcomes).filter(([, outcome]) => outcome.referral_required || outcome.follow_up_required || outcome.exploration_required),
    [outcomes],
  );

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
      topics: logger.topics || group.topics,
      themes: logger.themes || group.themes,
      common_discussion: logger.common_discussion || group.common_discussion,
      group_notes: logger.group_notes || group.group_notes,
      feedback: logger.feedback || group.feedback,
      recommendations: logger.recommendations || group.recommendations,
      next_steps: logger.next_steps || group.next_steps,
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
        exportGroupSessionSummary({ group: sessionPayload(), participants: roster, format });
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
    const refs = group.member_refs || [];
    const present = refs.filter((ref) => attendance[ref] === "present");
    const absent = refs.filter((ref) => attendance[ref] === "absent");
    const excused = refs.filter((ref) => attendance[ref] === "excused");
    const rate = refs.length ? Math.round((present.length / refs.length) * 100) : 0;

    const splitLines = (raw: unknown) =>
      String(raw || "")
        .split(/\r?\n|[;•]+/)
        .map((s) => s.trim())
        .filter(Boolean);

    const nextStepsList = splitLines(logger.next_steps).map((task) => ({
      task,
      timeline: "2–4 weeks",
      done: false,
    }));
    const discussionPoints = splitLines(logger.topics || logger.themes || logger.common_discussion);

    await base44.entities.CounsellingGroup.update(group.id, {
      ...logger,
      ...(nextStepsList.length ? { next_steps_list: nextStepsList } : {}),
      ...(discussionPoints.length ? { discussion_points: discussionPoints } : {}),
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

        const outcome = outcomeFor(ref);
        // Individual counselling requests are student-initiated only — group flags
        // stay on the session record and do not open a CounsellingRequest.
        if (outcome.follow_up_required && student.id && student.id !== ref) {
          await base44.entities.Student.update(student.id, { follow_up_status: "open" });
          await base44.entities.FollowUp.create({
            student_ref: ref,
            student_name: student.full_name,
            institution: student.school || group.institution,
            cohort: student.cohort || group.cohort,
            source: "group_session",
            previous_reference: group.group_ref,
            title: logger.next_steps || outcome.observations || `Group follow-up · ${group.name}`,
            objective: logger.next_steps || outcome.observations || "Follow up after group counselling session",
            counsellor_email: group.counsellor_email,
            counsellor_name: group.counsellor_name,
            due_date: todayISO(),
            mode: group.mode || "in_person",
            status: "open",
            next_action: logger.next_steps || "",
          });
        }

        if (attendance[ref] === "present" || logger.common_discussion) {
          notifyStudentFromPortal(
            ref,
            `Group Session Summary Available (${group.group_ref})`,
            `${group.name}: Discussion summary, recommendations and next steps are now ready in your Counselling history.`,
            "counselling",
          );
        }
      }),
    );

    appendCounsellorAudit(
      group.counsellor_name || "Career Counsellor",
      "Completed group counselling session",
      `${group.group_ref} (${group.name})`,
      `Attendance: ${present.length}/${refs.length} present · Group report saved for student profiles & permitted downloads`,
      { district: group.district, institution: group.institution, status: "completed" },
    );
    onSaved?.();
    toast.success("Session record saved and attendance submitted");
  }

  async function save() {
    setSaving(true);
    try {
      if (!online) {
        saveDraft(`group-session-${group.group_ref}`, `Session record · ${group.name}`, { attendance, outcomes, logger });
        toast.success("Your draft has been saved on this device and is waiting to sync.");
        return;
      }
      await persist();
    } catch (error) {
      saveDraft(`group-session-${group.group_ref}`, `Session record · ${group.name}`, { attendance, outcomes, logger }, persist);
      toast.error(
        error?.message
          ? `${error.message} — the record is held as a draft on this device.`
          : "We could not sync this record. Please review and retry.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2.5 sm:grid-cols-4">
        <div className="avenues-surface px-4 py-3.5">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Participants</p>
          <p className="mt-1 font-heading text-[22px] font-semibold tabular-nums">{members.length}</p>
        </div>
        <div className="avenues-surface px-4 py-3.5">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Present</p>
          <p className="mt-1 font-heading text-[22px] font-semibold tabular-nums text-emerald-700">{counts.present}</p>
        </div>
        <div className="avenues-surface px-4 py-3.5">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Absent / excused</p>
          <p className="mt-1 font-heading text-[22px] font-semibold tabular-nums">{counts.absent + counts.excused}</p>
        </div>
        <div className="avenues-surface px-4 py-3.5">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Not confirmed</p>
          <p className="mt-1 font-heading text-[22px] font-semibold tabular-nums text-amber-700">{counts.unconfirmed}</p>
        </div>
      </div>

      <Panel
        eyebrow="Attendance"
        title="Participant checklist"
        description="Mark each student, then record individual participation outcomes. Group discussion notes and individual confidential notes stay separate."
      >
        {members.length === 0 ? (
          <p className="text-[11.5px] text-muted-foreground">This group has no participants on record.</p>
        ) : (
          <ul className="divide-y divide-border/70">
            {members.map((student) => {
              const ref = student.student_ref || student.id;
              const isOpen = expanded === ref;
              const outcome = outcomeFor(ref);
              return (
                <li key={ref} className="py-2.5 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium">{student.full_name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {ref} · {student.grade || cohortShort(group.cohort)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      {ATTENDANCE_OPTIONS.map((option) => {
                        const active = attendance[ref] === option.key;
                        return (
                          <button
                            key={option.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setAttendance({ ...attendance, [ref]: option.key })}
                            className={`rounded-md border px-2 py-1 text-[10.5px] font-medium transition-colors ${
                              active
                                ? option.tone === "positive"
                                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                                  : option.tone === "critical"
                                    ? "border-rose-300 bg-rose-50 text-rose-700"
                                    : option.tone === "caution"
                                      ? "border-amber-300 bg-amber-50 text-amber-800"
                                      : "border-border bg-secondary text-foreground"
                                : "border-border text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? "" : ref)}
                        aria-expanded={isOpen}
                        className="ml-1 inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] text-muted-foreground hover:text-foreground"
                      >
                        Outcome <ChevronDown className={`h-3 w-3 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-2 grid gap-2 rounded-lg border border-border bg-secondary/30 p-2.5 sm:grid-cols-2">
                      <Field label="Participation notes">
                        <textarea
                          value={outcome.participation_notes}
                          onChange={(event) => setOutcome(ref, { participation_notes: event.target.value })}
                          className={textareaCls}
                          placeholder="How the student took part"
                        />
                      </Field>
                      <Field label="Questions raised">
                        <textarea
                          value={outcome.questions_raised}
                          onChange={(event) => setOutcome(ref, { questions_raised: event.target.value })}
                          className={textareaCls}
                          placeholder="What they asked"
                        />
                      </Field>
                      <Field label="Individual observations" className="sm:col-span-2">
                        <textarea
                          value={outcome.observations}
                          onChange={(event) => setOutcome(ref, { observations: event.target.value })}
                          className={textareaCls}
                          placeholder="Observations that belong to this student's record"
                        />
                      </Field>
                      <div className="flex flex-wrap gap-3 sm:col-span-2">
                        {[
                          { key: "exploration_required", label: "Additional exploration required" },
                          { key: "referral_required", label: "Encourage student to request 1:1 counselling" },
                          { key: "follow_up_required", label: "Follow-up required" },
                        ].map((flag) => (
                          <label key={flag.key} className="inline-flex items-center gap-1.5 text-[11px]">
                            <input
                              type="checkbox"
                              checked={outcome[flag.key]}
                              onChange={(event) => setOutcome(ref, { [flag.key]: event.target.checked })}
                              className="h-3.5 w-3.5 rounded border-input"
                            />
                            {flag.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel
        eyebrow="Documentation"
        title="Group session record"
        description="The shared record of what the group discussed. Individual notes stay on each student's own record."
        action={
          <Btn variant="outline" onClick={() => setShowLogger((value) => !value)}>
            {showLogger ? "Hide form" : "Open form"}
          </Btn>
        }
      >
        {showLogger && (
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Topics covered">
              <textarea value={logger.topics} onChange={(event) => setLogger({ ...logger, topics: event.target.value })} className={textareaCls} />
            </Field>
            <Field label="Themes discussed">
              <textarea value={logger.themes} onChange={(event) => setLogger({ ...logger, themes: event.target.value })} className={textareaCls} />
            </Field>
            <Field label="Common career guidance discussion" className="sm:col-span-2">
              <textarea
                value={logger.common_discussion}
                onChange={(event) => setLogger({ ...logger, common_discussion: event.target.value })}
                className={textareaCls}
              />
            </Field>
            <Field label="Group session notes" className="sm:col-span-2" hint="Shared record — do not include confidential individual detail.">
              <textarea value={logger.group_notes} onChange={(event) => setLogger({ ...logger, group_notes: event.target.value })} className={textareaCls} />
            </Field>
            <Field label="General student feedback">
              <textarea value={logger.feedback} onChange={(event) => setLogger({ ...logger, feedback: event.target.value })} className={textareaCls} />
            </Field>
            <Field label="Recommendations">
              <textarea
                value={logger.recommendations}
                onChange={(event) => setLogger({ ...logger, recommendations: event.target.value })}
                className={textareaCls}
              />
            </Field>
            <Field label="Next steps" className="sm:col-span-2">
              <input value={logger.next_steps} onChange={(event) => setLogger({ ...logger, next_steps: event.target.value })} className={inputCls} />
            </Field>
          </div>
        )}
      </Panel>

      <Panel eyebrow="Additional guidance" title="Flags raised in this session">
        {flagged.length === 0 ? (
          <p className="text-[11.5px] text-muted-foreground">
            No student has been flagged for extra guidance yet. Flagging is optional — not every participant needs individual
            counselling.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {flagged.map(([ref, outcome]) => {
              const student = members.find((member) => (member.student_ref || member.id) === ref);
              return (
                <li key={ref} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-2.5 py-1.5">
                  <span className="text-[11.5px] font-medium">{student?.full_name || ref}</span>
                  <span className="flex flex-wrap gap-1">
                    {outcome.exploration_required && <Chip tone="violet">Exploration</Chip>}
                    {outcome.referral_required && <Chip tone="caution">Encourage student 1:1 request</Chip>}
                    {outcome.follow_up_required && <Chip tone="info">Follow-up</Chip>}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-2 avenues-surface px-4 py-3.5">
        <p className="text-[10.5px] leading-snug text-muted-foreground">
          {group.status === "completed"
            ? "Session completed. Download the group session report anytime."
            : online
              ? "Submitting marks the session complete and updates each student's journey."
              : "You are offline. This record is saved on this device and joins the sync queue."}
        </p>
        <div className="flex items-center gap-1.5">
          <Link
            to="/counsellor/groups"
            className="rounded-md border border-border px-2.5 py-1.5 text-[11.5px] font-medium text-muted-foreground hover:text-foreground"
          >
            Back to groups
          </Link>
          {group.status === "completed" && (
            <>
              <Btn variant="outline" onClick={() => downloadReport("pdf")} disabled={downloading}>
                <Download className="h-3 w-3" aria-hidden="true" />
                {downloading ? "Preparing…" : "PDF"}
              </Btn>
              <Btn variant="outline" onClick={() => downloadReport("excel")} disabled={downloading}>
                <Download className="h-3 w-3" aria-hidden="true" /> Excel
              </Btn>
              <Btn variant="outline" onClick={() => downloadReport("csv")} disabled={downloading}>
                <Download className="h-3 w-3" aria-hidden="true" /> CSV
              </Btn>
            </>
          )}
          <Btn variant="outline" onClick={save} disabled={saving}>
            <Save className="h-3 w-3" aria-hidden="true" /> Save draft
          </Btn>
          <Btn onClick={save} disabled={saving}>
            <ClipboardCheck className="h-3 w-3" aria-hidden="true" />
            {saving ? "Saving…" : "Submit session record"}
          </Btn>
        </div>
      </div>

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        Session date {fmtDate(group.scheduled_date)} · documentation {group.documentation_status === "submitted" ? "submitted" : "pending"}.
        Attendance corrections are retained with the record's audit history.
      </p>
    </div>
  );
}