import { Link } from "@/lib/router";
import { CalendarClock, ClipboardList, Compass, FileText, Users } from "lucide-react";
import { Panel, Chip } from "@/components/counsellor/ui";
import { JOURNEY_STAGES, fmtDate, journeyIndex, labelFor, toneFor } from "@/lib/counsellor";

export function HistoryCard({ student, groups, requests, guidance, followups }) {
  const currentStage = JOURNEY_STAGES.find((stage) => stage.key === student.journey_stage);
  const planDocs = Array.isArray(student.plan_documents) ? student.plan_documents : [];
  const streamGuidance = student.stream_guidance;
  const editedPlan = student.edited_career_plan;
  const items = [
    ...(editedPlan?.updated_at
      ? [
          {
            key: "edited-report",
            date: editedPlan.updated_at,
            icon: FileText,
            title: "Edited career action plan",
            detail: `Saved by ${editedPlan.updated_by || "counsellor"}`,
            status: "shared",
            href: `/counsellor/students/${student.student_ref || student.id}/report`,
          },
        ]
      : []),
    ...(streamGuidance?.updated_at
      ? [
          {
            key: "stream-guidance",
            date: streamGuidance.updated_at,
            icon: Compass,
            title: "Stream & subject mapping",
            detail: streamGuidance.filename || `Updated by ${streamGuidance.updated_by || "counsellor"}`,
            status: streamGuidance.status || "shared",
            href: `/counsellor/guidance/${student.student_ref || student.id}`,
          },
        ]
      : []),
    ...planDocs.map((doc) => ({
      key: `d-${doc.id}`,
      date: doc.created_date,
      icon: FileText,
      title: doc.title || doc.filename || "Saved plan PDF",
      detail: `${doc.filename || "PDF"} · ${doc.counsellor_name || "Counsellor"}`,
      status: doc.status || "shared",
      href: `/counsellor/guidance/${student.student_ref || student.id}`,
    })),
    ...groups.map((group) => ({
      key: `g-${group.id}`,
      date: group.scheduled_date,
      icon: Users,
      title: `Group session · ${group.name}`,
      detail: `${group.profile_theme || "Profile-based group"} · ${group.institution}`,
      status: group.status,
      href: `/counsellor/groups/${group.group_ref || group.id}`,
    })),
    ...requests.map((request) => ({
      key: `r-${request.id}`,
      date: request.appointment_date || request.request_date,
      icon: ClipboardList,
      title: `Individual counselling · ${request.request_ref}`,
      detail: request.presenting_concern || "Referral recorded",
      status: request.status,
      href: `/counsellor/counselling/${request.request_ref || request.id}`,
    })),
    ...guidance.map((record) => ({
      key: `p-${record.id}`,
      date: record.updated_on || record.prepared_on,
      icon: Compass,
      title: record.kind === "stream_exploration" ? "Stream & subject exploration" : "Career pathway plan",
      detail: `Version ${record.version || 1} · ${record.counsellor_name || "Counsellor"}`,
      status: record.status,
      href: `/counsellor/guidance/${record.student_ref}`,
    })),
    ...followups.map((followup) => ({
      key: `f-${followup.id}`,
      date: followup.due_date,
      icon: CalendarClock,
      title: "Follow-up",
      detail: followup.objective || "Follow-up recorded",
      status: followup.status,
      href: "/counsellor/followups",
    })),
  ].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

  return (
    <Panel
      eyebrow="Continuity"
      title="Journey & counselling history"
      description="Records stay with the student through counsellor reassignment. Confidential notes are never shown here."
      action={<Chip tone="info">{items.length} records</Chip>}
    >
      <div className="mb-3 rounded-lg border border-border bg-secondary/40 px-3 py-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Current stage · {journeyIndex(student.journey_stage) + 1} of {JOURNEY_STAGES.length}
          {currentStage?.phase ? ` · ${currentStage.phase}` : ""}
        </p>
        <p className="mt-0.5 text-[12px] font-medium">{labelFor(student.journey_stage)}</p>
        {currentStage?.hint && (
          <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">{currentStage.hint}</p>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-[11.5px] text-muted-foreground">
          No counselling activity recorded yet. Start with the assessment review or a profile-based group session.
        </p>
      ) : (
        <ol className="relative space-y-2.5 border-l border-border pl-4">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.key} className="relative">
                <span className="absolute -left-[22px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-border bg-card">
                  <Icon className="h-2 w-2 text-muted-foreground" aria-hidden="true" />
                </span>
                <Link to={item.href} className="block hover:text-primary">
                  <p className="text-[11.5px] font-medium">{item.title}</p>
                  <p className="truncate text-[10.5px] text-muted-foreground">{item.detail}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[9.5px] text-muted-foreground">
                    <span className="tabular-nums">{fmtDate(item.date)}</span>
                    <Chip tone={toneFor(item.status)}>{labelFor(item.status)}</Chip>
                  </p>
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-3 flex items-start gap-1.5 border-t border-border pt-2.5 text-[10px] leading-snug text-muted-foreground">
        <FileText className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
        Audit: record created {fmtDate(student.created_date)} · last updated {fmtDate(student.updated_date)}. Historical
        counsellor attribution is preserved.
      </div>
    </Panel>
  );
}