"use client";

import { useMemo } from "react";
import { Link } from "@/lib/router";
import {
  ClipboardList,
  Compass,
  FileText,
  Layers3,
  MapPin,
  Phone,
  Route,
  Users,
  CalendarClock,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { Chip } from "@/components/counsellor/ui";
import { HistoryCard } from "@/components/counsellor/students/HistoryCard";
import {
  useStudentProfileRecord,
  useStudentProfileRef,
  useStudentSectionTab,
} from "@/components/counsellor/students/StudentProfileChrome";
import { fmtDate, journeyLabel, labelFor, toneFor } from "@/lib/counsellor";
import { effectiveMacroOf } from "@/lib/macroProfiling";
import { cn } from "@/lib/utils";

function CounsellorStudentDetailPage() {
  const studentRef = useStudentProfileRef();
  const { student } = useStudentProfileRecord(studentRef);
  const section = useStudentSectionTab("profile");

  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const requestsQ = useCollection(() => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }), []);
  const guidanceQ = useCollection(() => base44.entities.GuidanceRecord.list({ sort: "-updated_date", limit: 200 }), []);
  const followupsQ = useCollection(() => base44.entities.FollowUp.list({ sort: "due_date", limit: 200 }), []);

  const related = useMemo(() => {
    if (!student) return { groups: [], requests: [], guidance: [], followups: [], completedGroups: [], completedIndividual: [] };
    const ref = student.student_ref || student.id;
    const groups = groupsQ.items.filter((group) => (group.member_refs || []).includes(ref));
    const requests = requestsQ.items.filter((request) => request.student_ref === ref);
    return {
      groups,
      requests,
      guidance: guidanceQ.items.filter((record) => record.student_ref === ref),
      followups: followupsQ.items.filter((followup) => followup.student_ref === ref),
      completedGroups: groups.filter((group) => group.status === "completed"),
      completedIndividual: requests.filter((request) => ["completed", "closed"].includes(request.status)),
    };
  }, [student, groupsQ.items, requestsQ.items, guidanceQ.items, followupsQ.items]);

  if (!student) return null;

  const ref = student.student_ref || student.id;
  const basePath = `/counsellor/students/${encodeURIComponent(ref)}`;
  const macro = effectiveMacroOf(student);
  const view = section === "history" ? section : "profile";
  const hasGroupReport = related.completedGroups.length > 0;
  const hasIndividualReport = related.completedIndividual.length > 0;
  const groupStatusLabel = hasGroupReport
    ? "Completed"
    : ["assigned", "scheduled"].includes(student.group_status)
      ? labelFor(student.group_status)
      : "None yet";
  const individualStatusLabel = hasIndividualReport
    ? "Completed"
    : student.referral_status && student.referral_status !== "none"
      ? labelFor(student.referral_status)
      : "None yet";

  return (
    <div className="space-y-6">
      {view === "profile" && (
        <div className="space-y-6">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <StatusCard
              label="Journey"
              value={journeyLabel(student.journey_stage)}
              icon={Route}
              accent="sky"
              hint="Where they are in the counselling path"
            />
            <StatusCard
              label="Macro"
              value={macro?.label || "Not set"}
              icon={Layers3}
              accent="ember"
              hint={student.macro_profile_notes || macro?.label || "Shown inside Assessment"}
              href={`${basePath}/report`}
              cta="View in assessment"
            />
            <StatusCard
              label="Interest cluster"
              value={student.interest_cluster || "Not mapped yet"}
              icon={Compass}
              accent="violet"
              hint="Top interest from assessment"
            />
            <StatusCard
              label="Contact"
              value={student.phone || "No phone on file"}
              icon={Phone}
              accent="teal"
              hint={student.preferred_language || "English"}
            />
          </div>
          <PageRoleSummary>
            Student profile — use the status tiles to see journey, macro and assessment state, then open reports, sessions or follow-ups for this student.
          </PageRoleSummary>

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Status snapshot
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <StatusCard
                label="Assessment"
                value={labelFor(student.assessment_status)}
                tone={toneFor(student.assessment_status)}
                icon={FileText}
                accent="emerald"
                href={`${basePath}/report`}
                cta="View report"
                important={["pending", "in_progress", "assigned"].includes(student.assessment_status)}
              />
              <StatusCard
                label="Group session"
                value={groupStatusLabel}
                tone={hasGroupReport ? "positive" : toneFor(student.group_status)}
                icon={Users}
                accent="teal"
                href={hasGroupReport ? `${basePath}/report` : undefined}
                search={hasGroupReport ? { tab: "group" } : undefined}
                cta={hasGroupReport ? "Session report" : undefined}
                hint={hasGroupReport ? undefined : "Report appears after the group session is completed"}
              />
              <StatusCard
                label="1:1 session"
                value={individualStatusLabel}
                tone={hasIndividualReport ? "positive" : toneFor(student.referral_status)}
                icon={ClipboardList}
                accent="orange"
                href={hasIndividualReport ? `${basePath}/report` : undefined}
                search={hasIndividualReport ? { tab: "individual" } : undefined}
                cta={hasIndividualReport ? "Session report" : undefined}
                hint={hasIndividualReport ? undefined : "Report appears after the 1:1 session is completed"}
                important={!hasIndividualReport && ["referred", "scheduled", "requested"].includes(student.referral_status)}
              />
              <StatusCard
                label="Follow-up"
                value={student.follow_up_status === "none" ? "None yet" : labelFor(student.follow_up_status)}
                tone={toneFor(student.follow_up_status)}
                icon={CalendarClock}
                accent="amber"
                important={["due", "overdue", "pending"].includes(student.follow_up_status)}
              />
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#B35D2D]/45 bg-gradient-to-br from-[#FFF1E1] to-card px-4 py-3.5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#B35D2D]/12 text-[#B35D2D]">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4A2410]/70">Location</p>
                  <p className="mt-0.5 text-[13px] font-semibold text-[#4A2410]">
                    {[student.block, student.district].filter(Boolean).join(", ") || "Not recorded"}
                  </p>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Last activity {student.last_activity ? fmtDate(student.last_activity) : "—"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#B35D2D]/45 bg-gradient-to-br from-[#FFE8D0] to-card px-4 py-3.5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#B35D2D]/12 text-[#B35D2D]">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4A2410]/70">Reports</p>
                  <p className="mt-0.5 text-[13px] font-semibold text-[#4A2410]">
                    {student.report_viewed ? "Student opened their report" : "Report not opened yet"}
                  </p>
                </div>
              </div>
              <Link
                to={`${basePath}/report`}
                className="mt-2 inline-flex text-[11.5px] font-semibold text-[#B35D2D] hover:underline"
              >
                Jump to assessment report →
              </Link>
            </div>
          </div>
        </div>
      )}

      {view === "history" && (
        <HistoryCard
          student={student}
          groups={related.groups}
          requests={related.requests}
          guidance={related.guidance}
          followups={related.followups}
        />
      )}
    </div>
  );
}

/** Warm brand accents — same terracotta / peach family as Panel + overview cards. */
const ACCENT = {
  sky: {
    shell: "border-[#B35D2D]/45 from-[#FFF1E1]",
    icon: "bg-[#B35D2D]/12 text-[#B35D2D]",
    label: "text-[#4A2410]/70",
  },
  ember: {
    shell: "border-[#B35D2D]/55 from-[#FFE4C8]",
    icon: "bg-[#B35D2D]/15 text-[#B35D2D]",
    label: "text-[#B35D2D]",
  },
  violet: {
    shell: "border-[#9A5B3C]/45 from-[#FFF4EA]",
    icon: "bg-[#9A5B3C]/12 text-[#9A5B3C]",
    label: "text-[#4A2410]/70",
  },
  teal: {
    shell: "border-[#E57A1F]/40 from-[#FFF1E1]",
    icon: "bg-[#E57A1F]/15 text-[#E57A1F]",
    label: "text-[#B35D2D]/80",
  },
  emerald: {
    shell: "border-[#C9A227]/45 from-[#FFF8F0]",
    icon: "bg-[#C9A227]/18 text-[#8C4A24]",
    label: "text-[#4A2410]/70",
  },
  orange: {
    shell: "border-[#E57A1F]/45 from-[#FFE8D0]",
    icon: "bg-[#E57A1F]/15 text-[#E57A1F]",
    label: "text-[#B35D2D]",
  },
  amber: {
    shell: "border-[#D4B896]/70 from-[#FFF8F0]",
    icon: "bg-[#D4B896]/40 text-[#8C4A24]",
    label: "text-[#4A2410]/70",
  },
} as const;

function StatusCard({
  label,
  value,
  hint,
  tone,
  icon: Icon,
  accent = "sky",
  href,
  search,
  cta,
  important = false,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: string;
  icon: typeof FileText;
  accent?: keyof typeof ACCENT;
  href?: string;
  search?: Record<string, string>;
  cta?: string;
  important?: boolean;
}) {
  const palette = ACCENT[accent];
  const body = (
    <div
      className={cn(
        "rounded-2xl border bg-gradient-to-br to-card px-3.5 py-3 shadow-sm transition-shadow",
        palette.shell,
        important && "ring-2 ring-rose-400/50 shadow-md",
        href && "hover:shadow-md",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={cn("text-[10px] font-semibold uppercase tracking-[0.14em]", palette.label)}>{label}</p>
        <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg", palette.icon)}>
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-2 min-w-0">
        {tone ? (
          <Chip tone={tone as any} dot className="text-[11px]">
            {value}
          </Chip>
        ) : (
          <p className="truncate text-[14px] font-semibold leading-snug tracking-tight">{value}</p>
        )}
      </div>
      {hint && <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">{hint}</p>}
      {important && (
        <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-rose-600">Needs attention</p>
      )}
      {cta && href && (
        <p className={cn("mt-2 text-[11px] font-semibold", palette.label)}>{cta} →</p>
      )}
    </div>
  );

  if (!href) return body;
  return (
    <Link to={href} search={search || null} className="block focus-visible:outline-none">
      {body}
    </Link>
  );
}

export default CounsellorStudentDetailPage;
