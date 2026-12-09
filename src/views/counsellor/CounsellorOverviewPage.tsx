"use client";

import { useState } from "react";
import { Link } from "@/lib/router";
import { CalendarPlus, Download, FileSpreadsheet, FileText, Layers3 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { PageHeader } from "@/components/common/PageHeader";
import { useOverview } from "@/components/counsellor/overview/useOverview";
import { KpiGrid } from "@/components/counsellor/overview/KpiGrid";
import { AssessmentPanel } from "@/components/counsellor/overview/AssessmentPanel";
import { SchedulePanel } from "@/components/counsellor/overview/SchedulePanel";
import { PriorityPanel } from "@/components/counsellor/overview/PriorityPanel";
import { CoveragePanel, exportCoveragePack } from "@/components/counsellor/overview/CoveragePanel";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import {
  EMPTY_REPORT_FILTERS,
  ReportScopeFilters,
} from "@/components/counsellor/reports/ReportExportBar";
import { Btn } from "@/components/counsellor/ui";
import { type ReportGeoFilters } from "@/lib/counsellorReportExports";
import { hasRbacPermission } from "@/lib/rbac";

function CounsellorOverviewPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<ReportGeoFilters>({ ...EMPTY_REPORT_FILTERS });
  const [exporting, setExporting] = useState<"pdf" | "excel" | "csv" | null>(null);
  const overview = useOverview(user, filters);
  const firstName = (user?.full_name || "Counsellor").split(" ")[0];

  function handleExport(format: "pdf" | "excel" | "csv") {
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    if (exporting) return;
    setExporting(format);
    try {
      const result = exportCoveragePack({
        caseload: overview.caseload,
        filters,
        format,
        kpis: overview.kpis,
      });
      toast.success(`Downloaded ${result.filename}`);
    } catch (err: any) {
      toast.error(err?.message || "Could not export overview data");
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="My workspace"
        title={`Good day, ${firstName}`}
        description="See your caseload, complete profiling, and run group sessions. Open the schedule for session details."
        actions={
          <>
            <Link
              to="/counsellor/profiling"
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Layers3 className="h-3.5 w-3.5" aria-hidden="true" /> Profiling
            </Link>
            <Link
              to="/counsellor/groups/new"
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium transition-colors hover:border-primary/50 hover:text-primary"
            >
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Plan group session
            </Link>
          </>
        }
      />

      <OfflineNotice />
      {overview.loading && (
        <p className="text-[12px] text-muted-foreground">Loading your caseload…</p>
      )}

      <ReportScopeFilters
        filters={filters}
        onChange={setFilters}
        options={overview.filterOptions}
        title="Overview scope"
        description="One filter set for KPIs and coverage. District, block and institution keep location-coherent views — leave any field on All when you do not need it."
        matchingCount={overview.caseload.length}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-muted-foreground">
          Export KPIs and coverage for the selected scope
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <Btn variant="outline" onClick={() => handleExport("pdf")} disabled={Boolean(exporting)}>
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            {exporting === "pdf" ? "…" : "PDF"}
          </Btn>
          <Btn variant="outline" onClick={() => handleExport("excel")} disabled={Boolean(exporting)}>
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            {exporting === "excel" ? "…" : "Excel"}
          </Btn>
          <Btn variant="outline" onClick={() => handleExport("csv")} disabled={Boolean(exporting)}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {exporting === "csv" ? "…" : "CSV"}
          </Btn>
        </div>
      </div>

      <KpiGrid kpis={overview.kpis} coverage={overview.coverage} />

      <CoveragePanel caseload={overview.caseload} />

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <SchedulePanel schedule={overview.schedule} />
        <PriorityPanel priority={overview.priority} />
      </div>

      <AssessmentPanel assessment={overview.assessment} />
    </div>
  );
}

export default CounsellorOverviewPage;
