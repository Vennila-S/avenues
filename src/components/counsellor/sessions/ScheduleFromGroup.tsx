"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Search, UserMinus, UserPlus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useSync } from "@/components/counsellor/SyncStatus";
import { SessionForm } from "@/components/counsellor/groups/SessionForm";
import { Btn, Chip, Field, Panel, inputCls } from "@/components/counsellor/ui";
import {
  addDaysISO,
  autoOnlineMeetingLink,
  cohortObjective,
  fmtDate,
  journeyIndex,
  nextRef,
  scopedStudents,
} from "@/lib/counsellor";
import { appendCounsellorAudit } from "@/lib/demoStoreOps";
import { cn } from "@/lib/utils";

/** Schedule a new session from an existing group, with optional participant add/remove. */
export function ScheduleFromGroup({
  sourceGroup,
  students,
  groups,
  user,
  onDone,
}: {
  sourceGroup: any;
  students: any[];
  groups: any[];
  user: any;
  onDone: (group: any, error?: any) => void;
}) {
  const { online, saveDraft } = useSync();
  const [saving, setSaving] = useState(false);
  const [memberRefs, setMemberRefs] = useState<string[]>([...(sourceGroup.member_refs || [])]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({
    name: sourceGroup.name || "",
    theme: sourceGroup.profile_theme || "",
    purpose: sourceGroup.purpose || "",
    objective: sourceGroup.objective || cohortObjective(sourceGroup.cohort),
    date: addDaysISO(7),
    start: sourceGroup.start_time || "10:00",
    end: sourceGroup.end_time || "11:30",
    mode: "",
    venue: "",
  });

  const caseload = useMemo(() => scopedStudents(students, user), [students, user]);
  const byRef = useMemo(
    () => Object.fromEntries(caseload.map((student) => [student.student_ref || student.id, student])),
    [caseload],
  );

  const members = useMemo(
    () => memberRefs.map((ref) => byRef[ref] || { student_ref: ref, full_name: "Student record", school: "" }),
    [memberRefs, byRef],
  );

  const candidates = useMemo(() => {
    const term = query.trim().toLowerCase();
    return caseload
      .filter((student) => {
        const ref = student.student_ref || student.id;
        if (memberRefs.includes(ref)) return false;
        if (!term) {
          // Without search, show same-institution students first.
          if (!sourceGroup.institution) return true;
          return student.school === sourceGroup.institution;
        }
        const hay = `${student.full_name} ${student.student_ref} ${student.school} ${student.grade}`.toLowerCase();
        return hay.includes(term);
      })
      .slice(0, 40);
  }, [caseload, memberRefs, query, sourceGroup.institution]);

  const groupRef = useMemo(() => nextRef("EKH-GRP", groups, "group_ref"), [groups]);

  const ready = Boolean(
    memberRefs.length > 0 &&
      form.date &&
      form.start &&
      form.end &&
      form.mode &&
      (form.mode === "online" || form.venue.trim()),
  );

  function setField(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function addMember(student: any) {
    const ref = student.student_ref || student.id;
    if (!ref || memberRefs.includes(ref)) return;
    setMemberRefs((prev) => [...prev, ref]);
  }

  function removeMember(ref: string) {
    setMemberRefs((prev) => prev.filter((item) => item !== ref));
  }

  async function submit(status: string) {
    if (!ready) {
      toast.error(
        form.mode === "in_person" && !form.venue.trim()
          ? "Enter a venue for offline sessions."
          : !form.mode
            ? "Choose online or offline before scheduling."
            : "Add at least one participant and complete the schedule.",
      );
      return;
    }

    setSaving(true);
    const selectedStudents = memberRefs.map((ref) => byRef[ref]).filter(Boolean);
    const meetingLink = form.mode === "online" ? autoOnlineMeetingLink(groupRef) : "";
    const payload = {
      group_ref: groupRef,
      name: form.name.trim() || `${form.theme || "Group session"} · ${sourceGroup.institution || "Session"}`,
      profile_theme: form.theme.trim() || sourceGroup.profile_theme || "Shared assessment profile",
      purpose: form.purpose,
      institution: sourceGroup.institution || "",
      district: sourceGroup.district || "",
      block: sourceGroup.block || "",
      cohort: sourceGroup.cohort || "",
      class_range: [...new Set(selectedStudents.map((student) => student.grade).filter(Boolean))].join(", "),
      member_refs: memberRefs,
      member_count: memberRefs.length,
      scheduled_date: form.date,
      start_time: form.start,
      end_time: form.end,
      venue: form.mode === "online" ? meetingLink : form.venue.trim(),
      meeting_link: meetingLink,
      mode: form.mode === "online" ? "online" : "in_person",
      objective: form.objective || cohortObjective(sourceGroup.cohort),
      status,
      documentation_status: "pending",
      counsellor_email: user?.email || sourceGroup.counsellor_email || "",
      counsellor_name: user?.full_name || sourceGroup.counsellor_name || "Career counsellor",
      attendance_rate: 0,
      present_refs: [],
      absent_refs: [],
      excused_refs: [],
      cross_institution: false,
      cross_institution_reason: "",
      source_group_ref: sourceGroup.group_ref || sourceGroup.id || "",
      profiling_group_id: sourceGroup.profiling_group_id || "",
      macro_profile_key: sourceGroup.macro_profile_key || "",
      career_cluster_key: sourceGroup.career_cluster_key || "",
    };

    try {
      const created = await base44.entities.CounsellingGroup.create(payload);
      await Promise.all(
        selectedStudents.map((student) =>
          base44.entities.Student.update(student.id, {
            group_status: "assigned",
            ...(student.counsellor_email
              ? {}
              : { counsellor_email: user?.email || "", counsellor_name: user?.full_name || "Career counsellor" }),
            journey_stage:
              journeyIndex(student.journey_stage) < journeyIndex("group_assigned")
                ? "group_assigned"
                : student.journey_stage,
          }),
        ),
      );
      appendCounsellorAudit(
        user?.full_name || "Career Counsellor",
        "Scheduled group session from existing group",
        `${groupRef} (${payload.name})`,
        `From ${sourceGroup.group_ref} · ${memberRefs.length} participant(s) · ${payload.mode} · Status: ${status}`,
        { district: payload.district, institution: payload.institution, status },
      );
      onDone(created);
    } catch (error) {
      saveDraft(`group-${groupRef}`, `Group session ${groupRef}`, payload, async (draft) => {
        await base44.entities.CounsellingGroup.create(draft);
      });
      setSaving(false);
      onDone(null, error);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        <Panel
          eyebrow="Source group"
          title={sourceGroup.name || "Group"}
          description={`${sourceGroup.group_ref} · ${sourceGroup.institution || "Institution not recorded"} · last session ${fmtDate(sourceGroup.scheduled_date)}`}
        >
          <div className="flex flex-wrap gap-1.5">
            <Chip tone="info">{memberRefs.length} participants</Chip>
            {sourceGroup.profile_theme ? <Chip tone="ember">{sourceGroup.profile_theme}</Chip> : null}
            {sourceGroup.cohort ? <Chip tone="neutral">{sourceGroup.cohort}</Chip> : null}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            Add or remove students below, then schedule a new session. This creates a new session record linked to this
            group — it does not change the original completed session.
          </p>
        </Panel>

        <Panel eyebrow="Participants" title="Who is in this session">
          <ul className="max-h-56 space-y-1.5 overflow-y-auto">
            {members.length === 0 && (
              <li className="rounded-md border border-dashed border-border px-3 py-4 text-center text-[11.5px] text-muted-foreground">
                No participants yet — add students from your caseload.
              </li>
            )}
            {members.map((student) => {
              const ref = student.student_ref || student.id;
              return (
                <li
                  key={ref}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-card px-2.5 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium">{student.full_name || "Student"}</p>
                    <p className="truncate text-[10.5px] text-muted-foreground">
                      {ref} · {student.grade || "—"} · {student.school || "—"}
                    </p>
                  </div>
                  <Btn variant="ghost" onClick={() => removeMember(ref)} aria-label={`Remove ${student.full_name}`}>
                    <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                  </Btn>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 border-t border-border pt-3">
            <Field label="Add students">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={sourceGroup.institution ? "Search outside this institution…" : "Search caseload"}
                  className={cn(inputCls, "pl-8")}
                />
              </div>
            </Field>
            <ul className="mt-2 max-h-44 space-y-1 overflow-y-auto">
              {candidates.length === 0 ? (
                <li className="px-1 py-2 text-[11px] text-muted-foreground">
                  {query
                    ? "No matching students."
                    : "Everyone from this institution is already on the list. Search by name to add others."}
                </li>
              ) : (
                candidates.map((student) => {
                  const ref = student.student_ref || student.id;
                  return (
                    <li key={ref}>
                      <button
                        type="button"
                        onClick={() => addMember(student)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-secondary/60"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[11.5px] font-medium">{student.full_name}</span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {ref} · {student.school || "—"}
                          </span>
                        </span>
                        <UserPlus className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </Panel>
      </div>

      <SessionForm
        form={form}
        setField={setField}
        groupRef={groupRef}
        selectedCount={memberRefs.length}
        warnings={
          !form.mode
            ? [{ key: "mode", tone: "caution", text: "Choose whether this session is online or offline." }]
            : form.mode === "in_person" && !form.venue.trim()
              ? [{ key: "venue", tone: "caution", text: "Offline sessions need a venue before you can confirm." }]
              : []
        }
        onSubmit={submit}
        saving={saving}
        ready={ready}
        online={online}
        title="Schedule this session"
        description="Pick online or offline. Offline needs a venue. Confirming creates a new session from this group."
        confirmLabel="Schedule session"
      />
    </div>
  );
}
