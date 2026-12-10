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
import { Chip, EmptyRow, Panel } from "@/components/counsellor/ui";
import { Button } from "@/components/ui/button";
import {
  latestAssessmentOf,
  resolveStudentCareerReport,
  sortAssessmentsLatestFirst,
} from "@/lib/careerReport";
import { downloadStudentCareerReport } from "@/lib/careerReportPdf";
import { downloadIndividualCounsellingReport } from "@/lib/counsellingReports";
import { downloadGroupSessionReport } from "@/lib/groupSessionPdf";
import { originalReportStudent } from "@/lib/editReportPlan";
import { fmtDate, labelFor, toneFor } from "@/lib/counsellor";
import { REPORT_PDF_LANGUAGES, type ReportPdfLangCode } from "@/lib/reportLanguages";
import { downloadTablePdf } from "@/lib/reportExports";
import { downloadStudentAssessmentPdf } from "@/lib/studentAssessmentEngine";
import { cn } from "@/lib/utils";

function CounsellorStudentReportPage() {
  const studentRef = useStudentProfileRef();
  const { student } = useStudentProfileRecord(studentRef);
  const section = useStudentSectionTab("assessment");
  const tab =
    section === "individual" || section === "group" || section === "assessment" || section === "macro"
      ? section
      : "assessment";
  const [pdfLang, setPdfLang] = useState<ReportPdfLangCode>("en");
  const [busy, setBusy] = useState("");

  const assessmentsQ = useCollection(() => base44.entities.Assessment.list({ sort: "-completed_on", limit: 300 }), []);
  const guidanceQ = useCollection(() => base44.entities.GuidanceRecord.list({ sort: "-updated_date", limit: 300 }), []);
  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const requestsQ = useCollection(() => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }), []);
  const macroReportsQ = useCollection(
    () => base44.entities.MacroMentorshipReport.list({ sort: "-created_date", limit: 200 }),
    [],
  );

  const related = useMemo(() => {
    if (!student) return { guidance: [], groups: [], requests: [], macroReports: [], assessments: [] };
    const ref = student.student_ref || student.id;
    const assessments = sortAssessmentsLatestFirst(
      assessmentsQ.items.filter(
        (row) =>
          (row.student_ref === ref || row.student_id === student.id) &&
          (!row.status || ["completed", "reviewed"].includes(row.status)),
      ),
    );
    // Reports only for completed sessions — membership in a planned/scheduled group is not a report.
    return {
      guidance: guidanceQ.items.filter((row) => row.student_ref === ref),
      groups: groupsQ.items.filter(
        (group) => group.status === "completed" && (group.member_refs || []).includes(ref),
      ),
      requests: requestsQ.items.filter(
        (request) => request.student_ref === ref && ["completed", "closed"].includes(request.status),
      ),
      macroReports: macroReportsQ.items.filter((row) => row.student_ref === ref),
      assessments,
    };
  }, [student, assessmentsQ.items, guidanceQ.items, groupsQ.items, requestsQ.items, macroReportsQ.items]);

  if (!student) return null;

  const latestAssessment = latestAssessmentOf(related.assessments);
  // Latest completed attempt drives the main report (and profiling/grouping via student sync).
  const originalStudent = originalReportStudent({
    ...student,
    career_report: latestAssessment?.career_report || student.career_report,
    mbti_type: latestAssessment?.mbti_type || student.mbti_type,
    interest_cluster: latestAssessment?.interest_primary || student.interest_cluster,
    career_cluster_key: latestAssessment?.career_cluster_key || student.career_cluster_key,
    macro_profile_key:
      student.macro_profile_source === "counsellor"
        ? student.macro_profile_key
        : latestAssessment?.macro_profile_key || student.macro_profile_key,
  });
  const originalReport = resolveStudentCareerReport(originalStudent);

  async function downloadAssessment(lang?: ReportPdfLangCode) {
    if (busy) return;
    setBusy("assessment");
    try {
      const filename = await downloadStudentCareerReport(originalStudent, {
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

  async function downloadHistoryAttempt(assessment: any) {
    if (busy) return;
    setBusy(`history-${assessment.id}`);
    try {
      if (assessment.career_report) {
        const filename = await downloadStudentCareerReport(
          { ...student, career_report: assessment.career_report },
          { variant: "original", lang: pdfLang },
        );
        toast.success(`Downloaded ${filename}`);
      } else {
        await downloadStudentAssessmentPdf(student, assessment, related.guidance[0], { lang: pdfLang });
        toast.success(`Downloaded attempt #${assessment.attempt_number || "—"} PDF`);
      }
    } catch (error: any) {
      toast.error(error?.message || "Could not download this attempt");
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
        <>
          <AssessmentReportSection
            student={originalStudent}
            report={originalReport}
            variant="original"
            downloading={busy === "assessment"}
            onDownload={downloadAssessment}
            pdfLang={pdfLang}
            onPdfLangChange={setPdfLang}
            showLanguageDownload
            title={
              latestAssessment?.attempt_number
                ? `Assessment report · Attempt #${latestAssessment.attempt_number} (latest)`
                : "Assessment report"
            }
            description={
              related.assessments.length > 1
                ? "Showing the latest completed attempt. Earlier attempts stay in Assessment history below for download."
                : undefined
            }
            downloadLabel={`${REPORT_PDF_LANGUAGES.find((l) => l.code === pdfLang)?.label || "English"} PDF`}
          />

          <Panel
            eyebrow="Assessment history"
            title="Completed attempts"
            description="Every completed psychometric attempt stays on the student record. Download any prior report without changing the latest results used for profiling and grouping."
          >
            {related.assessments.length === 0 ? (
              <EmptyRow
                title="No completed assessments yet"
                description="Attempts appear here after the student or M&E submits the 106-question assessment."
              />
            ) : (
              <ul className="space-y-2.5">
                {related.assessments.map((assessment, index) => {
                  const isLatest = index === 0;
                  return (
                    <li
                      key={assessment.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/10 to-card px-3.5 py-3 shadow-sm"
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold">
                          Attempt #{assessment.attempt_number || related.assessments.length - index}
                          {isLatest ? " · Latest" : ""}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span>{fmtDate(assessment.completed_on || assessment.taken_date)}</span>
                          <span>·</span>
                          <span>
                            {assessment.mbti_type || "—"} · {assessment.interest_primary || "—"}
                            {assessment.interest_secondary ? ` / ${assessment.interest_secondary}` : ""}
                          </span>
                          {isLatest && (
                            <Chip tone="positive" className="text-[10px]">
                              Used for profiling
                            </Chip>
                          )}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-8 rounded-lg border-emerald-500/40 bg-card px-3 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-500/10"
                        disabled={busy === `history-${assessment.id}`}
                        onClick={() => downloadHistoryAttempt(assessment)}
                      >
                        {busy === `history-${assessment.id}` ? (
                          <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Download className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        PDF
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </>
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

      {tab === "macro" && (
        <SessionPanel
          eyebrow="Macro Mentorship"
          title="Macro Mentor"
          accent="amber"
          emptyTitle="No Macro Mentor reports"
          emptyDescription="Reports appear here after a Macro Mentorship session is completed."
          empty={related.macroReports.length === 0}
        >
          {related.macroReports.length === 0 ? null : (
            <ul className="space-y-2.5">
              {related.macroReports.map((report) => (
                <li
                  key={report.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-gradient-to-r from-amber-500/10 to-card px-3.5 py-3 shadow-sm"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold">
                      {report.group_name || "Macro group"} · {report.domain || "—"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {fmtDate(report.created_date)} · {report.counsellor_name || "Counsellor"}
                    </p>
                    <p className="mt-1.5 text-[12px] text-muted-foreground whitespace-pre-wrap line-clamp-3">
                      {report.note || "—"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-8 rounded-lg border-amber-500/40 bg-card px-3 text-[11px] font-semibold text-amber-900 hover:bg-amber-500/10"
                    disabled={busy === `macro-${report.id}`}
                    onClick={() => {
                      setBusy(`macro-${report.id}`);
                      try {
                        downloadTablePdf(
                          `macro-mentor-${report.group_name || report.id}`,
                          "Macro Mentorship Report",
                          student.full_name || report.student_ref,
                          [
                            { key: "field", label: "Field" },
                            { key: "value", label: "Value" },
                          ],
                          [
                            { field: "Student", value: student.full_name || "" },
                            { field: "Reference", value: report.student_ref || "" },
                            { field: "Group", value: report.group_name || "" },
                            { field: "Domain", value: report.domain || "" },
                            { field: "Note", value: report.note || "" },
                          ],
                          [
                            ["Counsellor", report.counsellor_name || ""],
                            ["Date", fmtDate(report.created_date)],
                          ],
                        );
                        toast.success("Downloaded Macro Mentor report");
                      } catch (error: any) {
                        toast.error(error?.message || "Could not download report");
                      } finally {
                        setBusy("");
                      }
                    }}
                  >
                    {busy === `macro-${report.id}` ? (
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
  accent: "orange" | "teal" | "amber";
  emptyTitle: string;
  emptyDescription: string;
  empty?: boolean;
  children: ReactNode;
}) {
  const shell =
    accent === "orange"
      ? "border-orange-500/30 from-orange-500/10"
      : accent === "amber"
        ? "border-amber-500/30 from-amber-500/10"
        : "border-teal-500/30 from-teal-500/10";
  const label =
    accent === "orange" ? "text-orange-800" : accent === "amber" ? "text-amber-900" : "text-teal-800";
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
