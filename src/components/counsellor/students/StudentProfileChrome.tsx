"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Link, useLocation } from "@/lib/router";
import {
  ArrowLeft,
  Download,
  FileText,
  GraduationCap,
  Loader2,
  MapPin,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { Loading } from "@/components/common/Loading";
import { Chip, Detail, EmptyRow } from "@/components/counsellor/ui";
import { Button } from "@/components/ui/button";
import { downloadStudentCareerReport } from "@/lib/careerReportPdf";
import { hasEditedCareerReport } from "@/lib/editReportPlan";
import { cohortLabel, journeyLabel, labelFor, toneFor } from "@/lib/counsellor";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "profile", label: "Profile", icon: UserRound, suffix: "" },
  { key: "report", label: "Assessment report", icon: FileText, suffix: "/report" },
] as const;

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

export function StudentProfileChrome({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  const studentRef = useStudentProfileRef();
  const { studentsQ, student } = useStudentProfileRecord(studentRef);
  const [downloading, setDownloading] = useState(false);
  const [downloadingEdited, setDownloadingEdited] = useState(false);

  if (studentsQ.loading) return <Loading label="Loading student profile…" />;

  if (!student) {
    return (
      <EmptyRow
        title={studentRef ? "Student not found in your caseload" : "Open a student from your caseload"}
        description={
          studentRef
            ? `No student matches “${studentRef}”. Pick a student from Assigned students — links now open their shared profile.`
            : "Use Assigned students and open a row. The profile URL must include their student reference (for example EKH-2026-001)."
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
  const pathname = location.pathname || "";
  const activeKey = pathname.endsWith("/report") ? "report" : "profile";
  const hasEdited = hasEditedCareerReport(student);

  const onDownloadReport = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const filename = await downloadStudentCareerReport(student, { variant: "original" });
      toast.success(`Downloaded ${filename}`);
    } catch (error) {
      console.error(error);
      toast.error("Could not download the career report. Try again.");
    } finally {
      setDownloading(false);
    }
  };

  const onDownloadEditedReport = async () => {
    if (downloadingEdited || !hasEdited) return;
    setDownloadingEdited(true);
    try {
      const filename = await downloadStudentCareerReport(student, { variant: "edited" });
      toast.success(`Downloaded ${filename}`);
    } catch (error) {
      console.error(error);
      toast.error("Could not download the edited report. Try again.");
    } finally {
      setDownloadingEdited(false);
    }
  };

  return (
    <div className="space-y-4">
      <Link
        to="/counsellor/students"
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Assigned students
      </Link>

      <div className="avenues-surface px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-primary">
              {cohortLabel(student.cohort)} · {student.student_ref || "No reference"}
            </p>
            <h1 className="mt-1 font-heading text-[24px] font-semibold leading-tight tracking-tight">
              {student.full_name}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <GraduationCap className="h-3 w-3" aria-hidden="true" /> {student.school || "Institution not recorded"}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" aria-hidden="true" /> {student.block || "Block not recorded"},{" "}
                {student.district || "East Khasi Hills"}
              </span>
              <span>{student.grade || "Class not recorded"}</span>
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" className="rounded-xl" onClick={onDownloadReport} disabled={downloading}>
                {downloading ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                )}
                {downloading ? "Preparing…" : "Download assessment report"}
              </Button>
              {hasEdited && (
                <Button
                  type="button"
                  className="rounded-xl"
                  onClick={onDownloadEditedReport}
                  disabled={downloadingEdited}
                >
                  {downloadingEdited ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {downloadingEdited ? "Preparing…" : "Download edited report"}
                </Button>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-1.5">
              <Chip tone={toneFor(student.assessment_status)} dot>
                Assessment: {labelFor(student.assessment_status)}
              </Chip>
              <Chip tone={toneFor(student.referral_status)} dot>
                Referral: {student.referral_status === "none" ? "None" : labelFor(student.referral_status)}
              </Chip>
              <Chip tone={toneFor(student.follow_up_status)} dot>
                Follow-up: {student.follow_up_status === "none" ? "None" : labelFor(student.follow_up_status)}
              </Chip>
            </div>
          </div>
        </div>

        <div className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <Detail label="Journey stage" value={journeyLabel(student.journey_stage)} />
          <Detail label="Preferred language" value={student.preferred_language || "English"} />
          <Detail label="Accessibility support" value={student.accessibility_support || "None recorded"} />
          <Detail label="Assigned counsellor" value={student.counsellor_email || user?.email} />
        </div>

        <div className="mt-4 flex flex-wrap gap-1 border-t border-border pt-3">
          {TABS.map((tab) => {
            const active = activeKey === tab.key;
            const Icon = tab.icon;
            const href = `${basePath}${tab.suffix}`;
            return (
              <Link
                key={tab.key}
                to={href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] transition-colors",
                  active
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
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
