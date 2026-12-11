"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Archive, ArrowLeft, RefreshCw } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { QualityChip, VerificationChip } from "@/components/admin/bits";
import { StudentDetail } from "@/components/admin/students/StudentDetail";
import { CorrectionForm } from "@/components/admin/students/CorrectionForm";
import { ChangeHistory } from "@/components/admin/students/ChangeHistory";
import { PageHeader } from "@/components/common/PageHeader";
import { Link, useNavigate } from "@/lib/router";
import { restoreArchivedStudent, softArchiveStudent } from "@/lib/admin-fns";
import { hasRbacPermission } from "@/lib/rbac";
import { useAuth } from "@/lib/AuthContext";
import { workspaceOf } from "@/lib/workspaces";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "record", label: "Record" },
  { key: "correct", label: "Correct record" },
  { key: "history", label: "Change history" },
];

function needsAdminCorrection(student) {
  if (!student) return false;
  if (student.registration_status === "returned") return true;
  return ["missing", "incorrect", "duplicate", "needs_review", "correction_pending"].includes(student.quality?.status);
}

function guidanceFor(student) {
  if (student.registration_status === "returned") {
    return "M&E returned this registration. Review the flagged details, correct them, and save so M&E can verify again.";
  }
  if (student.quality?.status === "duplicate") {
    return "A duplicate reference is suspected. Compare related records carefully. Admins can correct other fields but cannot create a new unique reference here.";
  }
  if (student.quality?.status === "missing" || student.quality?.missing?.length) {
    return "Required information is missing. Fill the blank fields and record a clear correction reason.";
  }
  if (student.quality?.status === "incorrect" || student.quality?.issues?.length) {
    return "Incorrect or mismatched information was flagged. Correct the entries against the institutional source.";
  }
  if (student.quality?.status === "reverification") {
    return "A previous correction touched verified eligibility information. The record is with M&E for re-verification — further edits will keep that review open.";
  }
  return "";
}

/** Full-page student record + correction workspace (replaces the old side drawer). */
export function StudentRecord({ student, initialTab }: { student: any; initialTab?: string | null }) {
  const { dataset, refresh } = useAdmin();
  const { user } = useAuth();
  const navigate = useNavigate();
  const workspace = workspaceOf(user);
  const canArchive = hasRbacPermission(workspace, "student_records_delete", "delete");
  const defaultTab = initialTab || (needsAdminCorrection(student) ? "correct" : "record");
  const [tab, setTab] = useState(defaultTab);
  const [archiving, setArchiving] = useState(false);
  const studentRef = student.student_ref || student.ref;
  const corrections = dataset.corrections.filter((row) => row.student_ref === studentRef);
  const guidance = useMemo(() => guidanceFor(student), [student]);
  const inProgrammeBase = student.registration_status === "verified" || Boolean(student.programme_base);
  const isArchived = Boolean(student.archived);

  function goBack() {
    navigate({ to: "/admin/students" });
  }

  function selectTab(next: string) {
    setTab(next);
    navigate({
      to: `/admin/students/${encodeURIComponent(student.id)}`,
      search: next === "record" ? {} : { tab: next },
      replace: true,
    });
  }

  async function handleArchive() {
    const ok = window.confirm("Archive student. Hidden from lists; can restore.");
    if (!ok) return;
    setArchiving(true);
    try {
      await softArchiveStudent({ data: { studentId: student.id } });
      refresh?.();
      goBack();
    } catch (error: any) {
      window.alert(error?.message || "Could not archive student.");
    } finally {
      setArchiving(false);
    }
  }

  async function handleRestore() {
    setArchiving(true);
    try {
      await restoreArchivedStudent({ data: { studentId: student.id } });
      refresh?.();
      goBack();
    } catch (error: any) {
      window.alert(error?.message || "Could not restore student.");
    } finally {
      setArchiving(false);
    }
  }

  useEffect(() => {
    setTab(initialTab || (needsAdminCorrection(student) ? "correct" : "record"));
  }, [student.id, initialTab]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/students"
          className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to student records
        </Link>
        <div className="flex flex-wrap items-center gap-1.5">
          {canArchive && isArchived ? (
            <button
              type="button"
              onClick={handleRestore}
              disabled={archiving}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-[11px] font-medium text-muted-foreground hover:text-foreground disabled:opacity-60"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {archiving ? "Restoring…" : "Restore"}
            </button>
          ) : null}
          {canArchive && !isArchived ? (
            <button
              type="button"
              onClick={handleArchive}
              disabled={archiving}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-[11px] font-medium text-muted-foreground hover:text-foreground disabled:opacity-60"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              {archiving ? "Archiving…" : "Archive"}
            </button>
          ) : null}
        </div>
      </div>

      <PageHeader
        eyebrow="Student record"
        title={student.full_name || student.name || "Unnamed record"}
        description={`${studentRef} · ${student.institution || "Institution not recorded"} — view details, correct permitted fields, check quality flags, or review change history.`}
      />

      <div className="flex flex-wrap items-center gap-1.5">
        <QualityChip status={student.quality.status} />
        <VerificationChip student={student} />
        {inProgrammeBase ? (
          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-medium text-emerald-800">
            Programme Base
          </span>
        ) : (
          <span className="rounded-md border border-border bg-secondary/60 px-1.5 py-0.5 text-[9.5px] text-muted-foreground">
            Registration Base only
          </span>
        )}
      </div>

      {guidance ? (
        <div className="flex gap-2 rounded-lg border border-amber-200/80 bg-amber-50 px-3.5 py-2.5 text-[11px] leading-snug text-amber-950">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <p>{guidance}</p>
        </div>
      ) : null}

      <div className="avenues-tabs w-fit">
        {TABS.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => selectTab(item.key)}
              aria-pressed={active}
              className={cn("avenues-tab", active && "avenues-tab-active")}
            >
              {item.label}
              {item.key === "history" && corrections.length > 0 && (
                <span
                  className={cn(
                    "ml-1.5 tabular-nums text-[10.5px]",
                    active ? "font-bold text-white/90" : "font-semibold text-[#B35D2D]",
                  )}
                >
                  {corrections.length}
                </span>
              )}
              {item.key === "correct" && needsAdminCorrection(student) && (
                <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-border bg-card px-4 py-4 sm:px-5 sm:py-5">
        {tab === "record" && <StudentDetail student={student} corrections={corrections} />}
        {tab === "correct" && <CorrectionForm student={student} onSaved={() => selectTab("history")} />}
        {tab === "history" && <ChangeHistory corrections={corrections} />}
      </div>
    </div>
  );
}
