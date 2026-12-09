"use client";

import { useState } from "react";
import { Link } from "@/lib/router";
import {
  CalendarPlus,
  ClipboardCheck,
  ClipboardList,
  Compass,
  Download,
  FileText,
  Flag,
  Loader2,
  Lock,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Panel } from "@/components/counsellor/ui";
import { guidanceLabelFor } from "@/lib/counsellor";
import { downloadStudentCareerReport } from "@/lib/careerReportPdf";
import { exportIndividualReportsPack, type ExportFormat } from "@/lib/counsellorReportExports";
import { hasRbacPermission } from "@/lib/rbac";

const ITEM =
  "flex items-center gap-2 rounded-lg border border-border px-2.5 py-2 text-[11.5px] font-medium transition-colors hover:border-primary/50 hover:bg-secondary/40 hover:text-primary";

const DISABLED_ITEM =
  "flex items-center gap-2 rounded-lg border border-border/60 bg-secondary/30 px-2.5 py-2 text-[11.5px] font-medium text-muted-foreground opacity-70";

export function QuickActions({ student }) {
  const ref = student.student_ref || student.id;
  const guidanceLabel = guidanceLabelFor(student.cohort);
  const verified = student.registration_status === "verified";
  const assessed = ["completed", "reviewed"].includes(student.assessment_status);
  const eligibleForCounselling = verified && assessed;
  const [downloading, setDownloading] = useState(false);

  const onDownloadReport = async (format: ExportFormat = "pdf") => {
    if (downloading) return;
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    setDownloading(true);
    try {
      if (format === "pdf") {
        const filename = await downloadStudentCareerReport(student, { variant: "original" });
        toast.success(`Downloaded ${filename}`);
      } else {
        const result = await exportIndividualReportsPack({
          students: [student],
          requests: [],
          groups: [],
          guidance: [],
          followups: [],
          filters: {},
          format,
        });
        toast.success(`Downloaded ${result.filename}`);
      }
    } catch (error) {
      console.error(error);
      toast.error("Could not download the career report. Try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Panel eyebrow="Actions" title="What you can do now">
      {!eligibleForCounselling && (
        <div className="mb-2.5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {!verified
              ? "Student is still awaiting M&E verification into the Programme Base. Counselling actions unlock after verification and assessment."
              : "Student has not completed their psychometric assessment yet. Counselling and group placement unlock after assessment."}
          </span>
        </div>
      )}

      <div className="grid gap-1.5">
        <button type="button" onClick={() => onDownloadReport("pdf")} disabled={downloading} className={`${ITEM} text-left`}>
          {downloading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {downloading ? "Preparing assessment report…" : "Download assessment report (PDF)"}
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" onClick={() => onDownloadReport("excel")} disabled={downloading} className={`${ITEM} text-left`}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" /> Excel summary
          </button>
          <button type="button" onClick={() => onDownloadReport("csv")} disabled={downloading} className={`${ITEM} text-left`}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" /> CSV summary
          </button>
        </div>
        <a href="#assessment" className={ITEM}>
          <FileText className="h-3.5 w-3.5" aria-hidden="true" /> View assessment summary
        </a>
        <Link to="/counsellor/students/$studentRef/report" params={{ studentRef: ref }} className={ITEM}>
          <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" /> Open assessment report
        </Link>
        {eligibleForCounselling ? (
          <>
            <Link to="/counsellor/groups" className={ITEM}>
              <Users className="h-3.5 w-3.5" aria-hidden="true" /> Log group attendance
            </Link>
            <Link to="/counsellor/guidance/$studentRef" params={{ studentRef: ref }} className={ITEM}>
              <Compass className="h-3.5 w-3.5" aria-hidden="true" /> {guidanceLabel}
            </Link>
            <Link to="/counsellor/counselling" className={ITEM}>
              <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" /> Review individual session requests
            </Link>
            <Link to="/counsellor/followups" className={ITEM}>
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Log a follow-up
            </Link>
          </>
        ) : (
          <>
            <span className={DISABLED_ITEM}>
              <Lock className="h-3.5 w-3.5" /> Group counselling (requires verification &amp; test)
            </span>
            <span className={DISABLED_ITEM}>
              <Lock className="h-3.5 w-3.5" /> {guidanceLabel} (requires verification &amp; test)
            </span>
            <span className={DISABLED_ITEM}>
              <Lock className="h-3.5 w-3.5" /> 1-on-1 counselling (requires verification &amp; test)
            </span>
          </>
        )}
        <a href="#history" className={ITEM}>
          <Flag className="h-3.5 w-3.5" aria-hidden="true" /> View journey history
        </a>
      </div>
      <p className="mt-2.5 text-[10px] leading-snug text-muted-foreground">
        Downloads the assessment report (Sameera-style): five dimensions, streams, subjects, 21 clusters and pathways from
        this student&apos;s results — the same record every role sees.
      </p>
    </Panel>
  );
}
