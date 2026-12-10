"use client";

import type { ReactNode } from "react";
import { useMemo } from "react";
import { useParams } from "next/navigation";
import { Link, useLocation } from "@/lib/router";
import {
  ArrowLeft,
  ClipboardList,
  FileText,
  History,
  UserRound,
  Users,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { Loading } from "@/components/common/Loading";
import { Chip, EmptyRow } from "@/components/counsellor/ui";
import { cohortShort, journeyLabel, labelFor, toneFor } from "@/lib/counsellor";
import { effectiveMacroOf } from "@/lib/macroProfiling";
import { cn } from "@/lib/utils";

/** Flat student sections — one row under the header (no nested subsessions). */
export const STUDENT_SECTION_TABS = [
  { key: "profile", label: "Profile", icon: UserRound, area: "profile" as const },
  { key: "history", label: "History", icon: History, area: "profile" as const },
  { key: "assessment", label: "Assessment", icon: FileText, area: "report" as const },
  { key: "individual", label: "1:1 session", icon: ClipboardList, area: "report" as const },
  { key: "group", label: "Group session", icon: Users, area: "report" as const },
] as const;

export type StudentSectionKey = (typeof STUDENT_SECTION_TABS)[number]["key"];

const TAB_ACCENT: Record<StudentSectionKey, string> = {
  profile: "data-[active=true]:bg-sky-500/15 data-[active=true]:text-sky-800 data-[active=true]:ring-sky-500/25",
  history: "data-[active=true]:bg-violet-500/15 data-[active=true]:text-violet-800 data-[active=true]:ring-violet-500/25",
  assessment: "data-[active=true]:bg-emerald-500/15 data-[active=true]:text-emerald-900 data-[active=true]:ring-emerald-500/25",
  individual: "data-[active=true]:bg-orange-500/15 data-[active=true]:text-orange-900 data-[active=true]:ring-orange-500/25",
  group: "data-[active=true]:bg-teal-500/15 data-[active=true]:text-teal-900 data-[active=true]:ring-teal-500/25",
};

const PROFILE_THEMES = [
  "from-sky-500/20 via-card to-teal-500/15",
  "from-violet-500/20 via-card to-fuchsia-500/10",
  "from-emerald-500/20 via-card to-lime-500/10",
  "from-orange-500/20 via-card to-amber-500/10",
  "from-rose-500/15 via-card to-orange-500/10",
  "from-indigo-500/20 via-card to-sky-500/10",
  "from-teal-500/20 via-card to-cyan-500/10",
  "from-primary/20 via-card to-amber-500/10",
];

function profileThemeFor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return PROFILE_THEMES[hash % PROFILE_THEMES.length];
}

function decodeStudentRef(raw: string | string[] | undefined) {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || value === "$studentRef") return "";
  try {
    return decodeURIComponent(String(value));
  } catch {
    return String(value);
  }
}

export function useStudentProfileRef() {
  const routeParams = useParams();
  return useMemo(() => decodeStudentRef(routeParams?.studentRef), [routeParams]);
}

export function useStudentProfileRecord(studentRef: string) {
  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const student = useMemo(() => {
    if (!studentRef) return undefined;
    return studentsQ.items.find(
      (row) =>
        row.student_ref === studentRef ||
        row.id === studentRef ||
        String(row.student_ref || "").toLowerCase() === studentRef.toLowerCase(),
    );
  }, [studentsQ.items, studentRef]);

  return { studentsQ, student };
}

export function useStudentSectionTab(defaultKey: StudentSectionKey = "profile"): StudentSectionKey {
  const location = useLocation();
  const raw = String(location.search?.tab || "");
  const match = STUDENT_SECTION_TABS.find((tab) => tab.key === raw);
  if (match) return match.key;
  if ((location.pathname || "").endsWith("/report")) return "assessment";
  return defaultKey;
}

function hrefForSection(basePath: string, key: StudentSectionKey) {
  const meta = STUDENT_SECTION_TABS.find((tab) => tab.key === key)!;
  if (meta.area === "profile") {
    if (key === "profile") return { to: basePath, search: null as Record<string, string> | null };
    return { to: basePath, search: { tab: key } };
  }
  if (key === "assessment") return { to: `${basePath}/report`, search: null as Record<string, string> | null };
  return { to: `${basePath}/report`, search: { tab: key } };
}

export function StudentProfileChrome({ children }: { children: ReactNode }) {
  const location = useLocation();
  const studentRef = useStudentProfileRef();
  const { studentsQ, student } = useStudentProfileRecord(studentRef);
  const activeKey = useStudentSectionTab();

  if (studentsQ.loading) return <Loading label="Loading student…" />;

  if (!student) {
    return (
      <EmptyRow
        title={studentRef ? "Student not found" : "Open a student from your caseload"}
        description={
          studentRef
            ? `No match for “${studentRef}”.`
            : "Use Assigned students and open a row."
        }
        action={
          <Link to="/counsellor/students" className="text-[11.5px] font-medium text-primary hover:underline">
            Back to assigned students
          </Link>
        }
      />
    );
  }

  const ref = student.student_ref || student.id;
  const basePath = `/counsellor/students/${encodeURIComponent(ref)}`;
  const macro = effectiveMacroOf(student);

  return (
    <div className="space-y-3">
      <Link
        to="/counsellor/students"
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Assigned students
      </Link>

      <div className="avenues-surface overflow-hidden ring-1 ring-border/60">
        <div className={cn("bg-gradient-to-br px-4 py-3.5", profileThemeFor(String(ref)))}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Student profile</p>
              <h1 className="mt-0.5 font-heading text-[22px] font-semibold leading-tight tracking-tight">{student.full_name}</h1>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                {ref} · {cohortShort(student.cohort)} · {student.grade || "—"} · {student.school || "—"}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Chip tone={toneFor(student.assessment_status)} dot className="bg-card/80 text-[10px] shadow-sm">
                {labelFor(student.assessment_status)}
              </Chip>
              <Chip tone="info" className="bg-card/80 text-[10px] shadow-sm">
                {journeyLabel(student.journey_stage)}
              </Chip>
              {macro && (
                <Chip tone="ember" className="bg-card/80 text-[10px] shadow-sm">
                  {macro.persona || macro.shortLabel}
                </Chip>
              )}
            </div>
          </div>
        </div>

        <div
          className="flex flex-wrap gap-1 border-t border-border/70 bg-secondary/25 px-2 py-2"
          role="tablist"
          aria-label="Student sections"
        >
          {STUDENT_SECTION_TABS.map((tab) => {
            const active = activeKey === tab.key;
            const Icon = tab.icon;
            const href = hrefForSection(basePath, tab.key);
            return (
              <Link
                key={tab.key}
                to={href.to}
                search={href.search}
                role="tab"
                aria-selected={active}
                data-active={active}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
                  "text-muted-foreground hover:bg-card hover:text-foreground",
                  active && "bg-card font-semibold shadow-sm ring-1",
                  TAB_ACCENT[tab.key],
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>

      {children}
    </div>
  );
}
