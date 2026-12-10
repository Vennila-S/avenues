import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Archive, RefreshCw, X } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { QualityChip, VerificationChip } from "@/components/admin/bits";
import { StudentDetail } from "@/components/admin/students/StudentDetail";
import { CorrectionForm } from "@/components/admin/students/CorrectionForm";
import { ChangeHistory } from "@/components/admin/students/ChangeHistory";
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

export function StudentDrawer({ student, onClose, initialTab }) {
  const { dataset, refresh } = useAdmin();
  const { user } = useAuth();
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

  async function handleArchive() {
    const ok = window.confirm("Archive student. Hidden from lists; can restore.");
    if (!ok) return;
    setArchiving(true);
    try {
      await softArchiveStudent({ data: { studentId: student.id } });
      refresh?.();
      onClose();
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
      onClose();
    } catch (error: any) {
      window.alert(error?.message || "Could not restore student.");
    } finally {
      setArchiving(false);
    }
  }

  useEffect(() => {
    setTab(initialTab || (needsAdminCorrection(student) ? "correct" : "record"));
  }, [student.id, initialTab]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Close record" onClick={onClose} className="absolute inset-0 bg-ink/40" />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-[600px] flex-col border-l border-border bg-background shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-primary">Student record</p>
            <h2 className="truncate font-heading text-[16px] font-semibold">
              {student.full_name || student.name || "Unnamed record"}
            </h2>
            <p className="mt-0.5 text-[10.5px] text-muted-foreground">
              {studentRef} · {student.institution}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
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
          </div>
          <div className="mt-1 flex shrink-0 items-center gap-1.5">
            {canArchive && isArchived ? (
              <button
                type="button"
                onClick={handleRestore}
                disabled={archiving}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[10.5px] font-medium text-muted-foreground hover:text-foreground disabled:opacity-60"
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
                className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[10.5px] font-medium text-muted-foreground hover:text-foreground disabled:opacity-60"
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                {archiving ? "Archiving…" : "Archive"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close student record"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {guidance ? (
          <div className="flex gap-2 border-b border-amber-200/80 bg-amber-50 px-4 py-2 text-[10.5px] leading-snug text-amber-950">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p>{guidance}</p>
          </div>
        ) : null}

        <div className="border-b border-border px-3 py-2">
          <div className="inline-flex flex-wrap gap-1 rounded-full border border-primary/15 bg-primary/[0.07] p-1">
            {TABS.map((item) => {
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[12px] font-medium tracking-tight transition-all",
                    active
                      ? "bg-primary font-semibold text-primary-foreground shadow-[var(--surface-shadow-sm)]"
                      : "text-foreground/80 hover:bg-card/70 hover:text-foreground",
                  )}
                >
                  {item.label}
                  {item.key === "history" && corrections.length > 0 && (
                    <span
                      className={cn(
                        "ml-1.5 tabular-nums text-[10.5px]",
                        active ? "font-bold text-primary-foreground/90" : "font-semibold text-primary",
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
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {tab === "record" && <StudentDetail student={student} corrections={corrections} />}
          {tab === "correct" && <CorrectionForm student={student} onSaved={() => setTab("history")} />}
          {tab === "history" && <ChangeHistory corrections={corrections} />}
        </div>
      </div>
    </div>
  );
}
