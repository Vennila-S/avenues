"use client";

import { useState } from "react";
import { Link } from "@/lib/router";
import { Download, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Panel, Chip, Btn } from "@/components/counsellor/ui";
import { downloadStudentCareerReport } from "@/lib/careerReportPdf";
import { downloadStreamExplorationPdf } from "@/lib/streamExplorationPdf";
import { downloadPathwayPlanPdf } from "@/lib/pathwayPlanPdf";
import { hasEditedCareerReport } from "@/lib/editReportPlan";
import { fmtDate, labelFor, toneFor } from "@/lib/counsellor";

type GuidanceLike = {
  id?: string;
  kind?: string;
  status?: string;
  version?: number;
  updated_on?: string;
  prepared_on?: string;
  counsellor_name?: string;
  selected_streams?: any[];
  selected_subjects?: any[];
  selected_pathways?: any[];
};

type Props = {
  student: Record<string, any>;
  guidance?: GuidanceLike[];
};

type ReportRow = {
  key: string;
  title: string;
  detail: string;
  status?: string;
  date?: string;
  kind: "assessment" | "edited" | "stream" | "pathway" | "document";
  href?: string;
  canDownload?: boolean;
};

export function SavedReportsPanel({ student, guidance = [] }: Props) {
  const [busyKey, setBusyKey] = useState("");
  const ref = student.student_ref || student.id;
  const planDocs = Array.isArray(student.plan_documents) ? student.plan_documents : [];
  const streamGuidance = student.stream_guidance;
  const hasEdited = hasEditedCareerReport(student);
  const streamRecord = guidance.find((row) => row.kind === "stream_exploration");
  const pathwayRecord = guidance.find((row) => row.kind === "pathway_plan");

  const rows: ReportRow[] = [
    {
      key: "assessment",
      title: "Original assessment report",
      detail: "Psychometric results · downloadable PDF",
      status: student.assessment_status || "available",
      date: student.updated_date,
      kind: "assessment",
      href: `/counsellor/students/${encodeURIComponent(ref)}/report`,
      canDownload: true,
    },
  ];

  if (hasEdited) {
    rows.push({
      key: "edited",
      title: "Edited career action plan",
      detail: `Saved by ${student.edited_career_plan?.updated_by || "counsellor"} · original assessment unchanged`,
      status: "shared",
      date: student.edited_career_plan?.updated_at,
      kind: "edited",
      href: `/counsellor/students/${encodeURIComponent(ref)}/report`,
      canDownload: true,
    });
  }

  if (streamGuidance || streamRecord) {
    rows.push({
      key: "stream",
      title: "Stream & subject mapping report",
      detail: streamGuidance?.filename
        ? `File · ${streamGuidance.filename}`
        : "Class 9–10 stream and subject guidance",
      status: streamGuidance?.status || streamRecord?.status || "draft",
      date: streamGuidance?.updated_at || streamRecord?.updated_on || streamRecord?.prepared_on,
      kind: "stream",
      href: `/counsellor/students/${encodeURIComponent(ref)}/report`,
      canDownload: Boolean(
        streamGuidance?.selected_streams?.length ||
          streamGuidance?.selected_subjects?.length ||
          streamRecord?.selected_streams?.length ||
          streamRecord?.selected_subjects?.length,
      ),
    });
  }

  if (pathwayRecord || student.pathway_status) {
    rows.push({
      key: "pathway",
      title: "Career pathway plan",
      detail: pathwayRecord
        ? `Version ${pathwayRecord.version || 1} · ${pathwayRecord.counsellor_name || "Counsellor"}`
        : `Status · ${labelFor(student.pathway_status)}`,
      status: pathwayRecord?.status || student.pathway_status,
      date: pathwayRecord?.updated_on || pathwayRecord?.prepared_on,
      kind: "pathway",
      href: `/counsellor/students/${encodeURIComponent(ref)}/report`,
      canDownload: Boolean(pathwayRecord?.selected_pathways?.length),
    });
  }

  for (const doc of planDocs) {
    const already =
      (doc.kind === "stream_exploration" && rows.some((row) => row.key === "stream")) ||
      (doc.kind === "pathway_plan" && rows.some((row) => row.key === "pathway")) ||
      (doc.kind === "edited_report" && rows.some((row) => row.key === "edited"));
    if (already) continue;
    rows.push({
      key: `doc-${doc.id}`,
      title: doc.title || doc.filename || "Saved plan PDF",
      detail: doc.filename || "Stored on student profile",
      status: doc.status || "shared",
      date: doc.created_date,
      kind: "document",
      href: `/counsellor/students/${encodeURIComponent(ref)}/report`,
      canDownload: false,
    });
  }

  async function downloadRow(row: ReportRow) {
    if (busyKey) return;
    setBusyKey(row.key);
    try {
      let filename = "";
      if (row.kind === "assessment") {
        filename = await downloadStudentCareerReport(student, { variant: "original" });
      } else if (row.kind === "edited") {
        filename = await downloadStudentCareerReport(student, { variant: "edited" });
      } else if (row.kind === "stream") {
        const streams = streamGuidance?.selected_streams || streamRecord?.selected_streams || [];
        const subjects = streamGuidance?.selected_subjects || streamRecord?.selected_subjects || [];
        filename = await downloadStreamExplorationPdf({
          student,
          streams,
          subjects,
          counsellorName: streamGuidance?.updated_by || streamRecord?.counsellor_name,
          status: streamGuidance?.status || streamRecord?.status,
        });
      } else if (row.kind === "pathway") {
        filename = await downloadPathwayPlanPdf({
          student,
          pathways: pathwayRecord?.selected_pathways || [],
          counsellorName: pathwayRecord?.counsellor_name,
          status: pathwayRecord?.status,
        });
      }
      if (filename) toast.success(`Downloaded ${filename}`);
    } catch (error: any) {
      console.error(error);
      toast.error(error?.message || "Could not download this report");
    } finally {
      setBusyKey("");
    }
  }

  return (
    <Panel
      eyebrow="Student profile"
      title="Saved reports"
      description="Assessment, edited plan, stream mapping and pathway plans stored on this student."
      action={<Chip tone="info">{rows.length}</Chip>}
    >
      <ul className="space-y-2">
        {rows.map((row) => (
          <li
            key={row.key}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2.5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <p className="text-[12px] font-medium">{row.title}</p>
                {row.status && (
                  <Chip tone={toneFor(row.status)}>{labelFor(row.status)}</Chip>
                )}
              </div>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">{row.detail}</p>
              {row.date && (
                <p className="mt-0.5 text-[10px] tabular-nums text-muted-foreground">{fmtDate(row.date)}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {row.href && (
                <Link
                  to={row.href}
                  className="inline-flex items-center rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground hover:border-primary/40 hover:text-primary"
                >
                  Open
                </Link>
              )}
              {row.canDownload && (
                <Btn
                  variant="outline"
                  onClick={() => downloadRow(row)}
                  disabled={Boolean(busyKey)}
                >
                  {busyKey === row.key ? (
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="h-3 w-3" aria-hidden="true" />
                  )}
                  Download
                </Btn>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
