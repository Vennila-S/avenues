"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { useOverview } from "@/components/counsellor/overview/useOverview";
import { KpiGrid } from "@/components/counsellor/overview/KpiGrid";
import { AssessmentPanel } from "@/components/counsellor/overview/AssessmentPanel";
import { SchedulePanel } from "@/components/counsellor/overview/SchedulePanel";
import { PriorityPanel } from "@/components/counsellor/overview/PriorityPanel";
import { CoveragePanel, exportCoveragePack } from "@/components/counsellor/overview/CoveragePanel";
import { StudentReportOverviewPanel } from "@/components/counsellor/overview/StudentReportOverviewPanel";
import {
  buildStudentReportOverview,
  exportStudentReportOverviewPack,
} from "@/components/counsellor/overview/reportOverviewModel";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { DownloadMenu, type DownloadFormat } from "@/components/counsellor/DownloadMenu";
import {
  EMPTY_REPORT_FILTERS,
  ReportScopeFilters,
} from "@/components/counsellor/reports/ReportExportBar";
import { Segmented } from "@/components/counsellor/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { type ReportGeoFilters } from "@/lib/counsellorReportExports";
import { hasRbacPermission } from "@/lib/rbac";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "report_overview", label: "Student report overview" },
];

function CounsellorOverviewPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<ReportGeoFilters>({ ...EMPTY_REPORT_FILTERS });
  const [tab, setTab] = useState("overview");
  const [exporting, setExporting] = useState<DownloadFormat | null>(null);
  const overview = useOverview(user, filters);

  const reportModel = useMemo(
    () => buildStudentReportOverview(overview.caseload || []),
    [overview.caseload],
  );

  async function handleExport(format: DownloadFormat) {
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    if (exporting) return;
    setExporting(format);
    try {
      const result =
        tab === "report_overview"
          ? await exportStudentReportOverviewPack({
              model: reportModel,
              filters,
              format,
            })
          : await exportCoveragePack({
              caseload: overview.caseload,
              filters,
              format,
              kpis: overview.kpis,
            });
      toast.success(`Downloaded ${result.filename}`);
    } catch (err: any) {
      toast.error(err?.message || "Could not export data");
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Counsellor workspace · Caseload"
        title="Dashboard"
        description="Caseload snapshot · filters apply to every panel below"
        actions={<DownloadMenu onDownload={handleExport} busy={exporting} disabled={overview.loading} />}
      />

      <OfflineNotice />

      <ReportScopeFilters
        compact
        filters={filters}
        onChange={setFilters}
        options={overview.filterOptions}
        title="Filters"
        matchingCount={overview.caseload.length}
        hideSearch
        hideStudent
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented options={TABS} value={tab} onChange={setTab} />
        {overview.loading && (
          <p className="text-[11px] text-muted-foreground">Loading caseload…</p>
        )}
      </div>

      {tab === "overview" ? (
        <div className="space-y-6">
          <KpiGrid kpis={overview.kpis} coverage={overview.coverage} />
          <PageRoleSummary>
            Your caseload hub — scan assigned students, assessment progress, queue and follow-ups, then open coverage, schedule and priority panels to plan today’s work.
          </PageRoleSummary>
          <CoveragePanel caseload={overview.caseload} />
          <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
            <SchedulePanel schedule={overview.schedule} />
            <div className="space-y-6">
              <PriorityPanel priority={overview.priority} />
              <AssessmentPanel assessment={overview.assessment} />
            </div>
          </div>
        </div>
      ) : (
        <div className={cn("space-y-6")}>
          <StudentReportOverviewPanel caseload={overview.caseload} />
        </div>
      )}
    </div>
  );
}

export default CounsellorOverviewPage;
