"use client";

import { Download } from "lucide-react";
import { toast } from "sonner";
import { exportCaseloadInFormat, type ExportFormat } from "@/lib/counsellorReportExports";
import { hasRbacPermission } from "@/lib/rbac";

export function ExportCaseload({ students, filters }) {
  function handleExport(format: ExportFormat) {
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    try {
      const result = exportCaseloadInFormat({ students, filters, format });
      toast.success(`Downloaded ${result.filename} · ${result.count} record(s)`);
    } catch (error) {
      console.error(error);
      toast.error("Could not export the caseload.");
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      {(["pdf", "excel", "csv"] as ExportFormat[]).map((format) => (
        <button
          key={format}
          type="button"
          onClick={() => handleExport(format)}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium hover:border-primary/50 hover:text-primary"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" /> {format === "excel" ? "Excel" : format.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
