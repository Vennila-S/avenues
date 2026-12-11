"use client";

import { toast } from "sonner";
import { DownloadMenu } from "@/components/counsellor/DownloadMenu";
import { exportCaseloadInFormat, type ExportFormat } from "@/lib/counsellorReportExports";
import { hasRbacPermission } from "@/lib/rbac";

export function ExportCaseload({ students, filters }) {
  async function handleExport(format: ExportFormat) {
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    try {
      const result = await exportCaseloadInFormat({ students, filters, format });
      toast.success(`Downloaded ${result.filename} · ${result.count} record(s)`);
    } catch (error) {
      console.error(error);
      toast.error("Could not export the caseload.");
    }
  }

  return <DownloadMenu onDownload={handleExport} />;
}
