"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { AssessmentReportSection } from "@/components/counsellor/students/AssessmentReportSection";
import {
  useStudentProfileRecord,
  useStudentProfileRef,
  useStudentSectionTab,
} from "@/components/counsellor/students/StudentProfileChrome";
import { Chip, EmptyRow } from "@/components/counsellor/ui";
import { Button } from "@/components/ui/button";
import { resolveStudentCareerReport } from "@/lib/careerReport";
import { downloadStudentCareerReport } from "@/lib/careerReportPdf";
import { downloadIndividualCounsellingReport } from "@/lib/counsellingReports";
import { downloadGroupSessionReport } from "@/lib/groupSessionPdf";
import { originalReportStudent } from "@/lib/editReportPlan";
import { fmtDate, labelFor, toneFor } from "@/lib/counsellor";
import { REPORT_PDF_LANGUAGES, type ReportPdfLangCode } from "@/lib/reportLanguages";
import { cn } from "@/lib/utils";

function CounsellorStudentReportPage() {
  const studentRef = useStudentProfileRef();
  const { student } = useStudentProfileRecord(studentRef);
  const section = useStudentSectionTab("assessment");
  const tab = section === "individual" || section === "group" || section === "assessment" ? section : "assessment";
  const [pdfLang, setPdfLang] = useState<ReportPdfLangCode>("en");
  const [busy, setBusy] = useState("");

  const guidanceQ = useCollection(() => base44.entities.GuidanceRecord.list({ sort: "-updated_date", limit: 300 }), []);
  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const requestsQ = useCollection(() => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }), []);

  const related = useMemo(() => {
    if (!student) return { guidance: [], groups: [], requests: [] };
    const ref = student.student_ref || student.id;
    // Reports only for completed sessions — membership in a planned/scheduled group is not a report.
    return {
      guidance: guidanceQ.items.filter((row) => row.student_ref === ref),
      groups: groupsQ.items.filter(
        (group) => group.status === "completed" && (group.member_refs || []).includes(ref),
      ),
      requests: requestsQ.items.filter(
        (request) => request.student_ref === ref && ["completed", "closed"].includes(request.status),
      ),
    };
  }, [student, guidanceQ.items, groupsQ.items, requestsQ.items]);

  if (!student) return null;

  const originalStudent = originalReportStudent(student);
  const originalReport = resolveStudentCareerReport(originalStudent);

  async function downloadAssessment(lang?: ReportPdfLangCode) {
    if (busy) return;
    setBusy("assessment");
    try {
      const filename = await downloadStudentCareerReport(student, {
        variant: "original",
        lang: lang || pdfLang,
      });
      toast.success(`Downloaded ${filename}`);
    } catch (error) {
      console.error(error);
      toast.error("Could not download the assessment report.");
    } finally {
      setBusy("");
    }
  }

  async function downloadIndividual(request: any) {
    if (busy) return;
    setBusy(`individual-${request.id}`);
    try {
      await downloadIndividualCounsellingReport(student, request);
      toast.success("Downloaded 1:1 session report");
    } catch (error: any) {
      toast.error(error?.message || "Could not download 1:1 session report");
    } finally {
      setBusy("");
    }
  }

  async function downloadGroup(group: any) {
    if (busy) return;
    setBusy(`group-${group.id}`);
    try {
      await downloadGroupSessionReport(group, [student]);
      toast.success("Downloaded group session report");
    } catch (error: any) {
      toast.error(error?.message || "Could not download group session report");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-3">
      {tab === "assessment" && (
        <AssessmentReportSection
          student={originalStudent}
          report={originalReport}
          variant="original"
          downloading={busy === "assessment"}
          onDownload={downloadAssessment}
          pdfLang={pdfLang}
          onPdfLangChange={setPdfLang}
          showLanguageDownload
          title="Assessment report"
          downloadLabel={`${REPORT_PDF_LANGUAGES.find((l) => l.code === pdfLang)?.label || "English"} PDF`}
        />
      )}

      {tab === "individual" && (
        <SessionPanel
          eyebrow="1:1 session report"
          title="Individual counselling"
          accent="orange"
          emptyTitle="No completed 1:1 sessions"
          emptyDescription="Completed individual sessions appear here for download."
        >
          {related.requests.length === 0 ? null : (
            <ul className="space-y-2.5">
              {related.requests.map((request) => (
                <li
                  key={request.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-500/25 bg-gradient-to-r from-orange-500/10 to-card px-3.5 py-3 shadow-sm"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold">{request.focus || request.objective || "1:1 session"}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {fmtDate(request.scheduled_for || request.request_date)} · {labelFor(request.status)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-8 rounded-lg border-orange-500/40 bg-card px-3 text-[11px] font-semibold text-orange-900 hover:bg-orange-500/10"
                    disabled={busy === `individual-${request.id}`}
                    onClick={() => downloadIndividual(request)}
                  >
                    {busy === `individual-${request.id}` ? (
                      <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Download className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    PDF
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </SessionPanel>
      )}

      {tab === "group" && (
        <SessionPanel
          eyebrow="Group session report"
          title="Group counselling"
          accent="teal"
          emptyTitle="No group sessions"
          emptyDescription="Groups that include this student appear here."
          empty={related.groups.length === 0}
        >
          {related.groups.length === 0 ? null : (
            <ul className="space-y-2.5">
              {related.groups.map((group) => (
                <li
                  key={group.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-500/25 bg-gradient-to-r from-teal-500/10 to-card px-3.5 py-3 shadow-sm"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold">{group.name || "Group session"}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span>{fmtDate(group.scheduled_date || group.completed_on)}</span>
                      <Chip tone={toneFor(group.status)} className="text-[10px]">
                        {labelFor(group.status)}
                      </Chip>
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-8 rounded-lg border-teal-500/40 bg-card px-3 text-[11px] font-semibold text-teal-900 hover:bg-teal-500/10"
                    disabled={busy === `group-${group.id}` || group.status !== "completed"}
                    onClick={() => downloadGroup(group)}
                  >
                    {busy === `group-${group.id}` ? (
                      <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Download className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    PDF
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </SessionPanel>
      )}

    </div>
  );
}

function SessionPanel({
  eyebrow,
  title,
  accent,
  emptyTitle,
  emptyDescription,
  empty,
  children,
}: {
  eyebrow: string;
  title: string;
  accent: "orange" | "teal";
  emptyTitle: string;
  emptyDescription: string;
  empty?: boolean;
  children: ReactNode;
}) {
  const shell =
    accent === "orange"
      ? "border-orange-500/30 from-orange-500/10"
      : "border-teal-500/30 from-teal-500/10";
  const label = accent === "orange" ? "text-orange-800" : "text-teal-800";
  const isEmpty = empty ?? !children;

  return (
    <div className={cn("overflow-hidden rounded-2xl border bg-gradient-to-br to-card shadow-sm", shell)}>
      <div className="border-b border-border/50 px-4 py-3.5">
        <p className={cn("text-[10px] font-semibold uppercase tracking-[0.16em]", label)}>{eyebrow}</p>
        <h2 className="mt-0.5 font-heading text-[16px] font-semibold tracking-tight">{title}</h2>
      </div>
      <div className="p-3.5">
        {isEmpty ? <EmptyRow title={emptyTitle} description={emptyDescription} /> : children}
      </div>
    </div>
  );
}

export default CounsellorStudentReportPage;
