import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { useClient } from "@/components/client/ClientProvider";
import { downloadBtn } from "@/components/client/ui";
import { annexureMeta, downloadCsv, downloadExcel } from "@/lib/client-export";
import { filtersSummary } from "@/lib/client-model";
import { buildAnnexure } from "@/lib/client-reports";
import { downloadTablePdf } from "@/lib/reportExports";
import { cn } from "@/lib/utils";

export function ExportButtons({ annexureKey, reportName, className }) {
  const { model } = useClient();
  const annexure = buildAnnexure(annexureKey, model);
  const downloads = model.permissions?.downloads || {};
  if (!annexure || (!downloads.pdf && !downloads.excel && !downloads.csv)) return null;

  const filtersText = filtersSummary(model.meta.filters, model.meta.period);
  const meta = annexureMeta({ name: reportName, filtersSummary: filtersText }, annexure, model);

  const exportPdf = () => {
    downloadTablePdf(
      reportName,
      reportName,
      annexure.description || filtersText,
      annexure.columns,
      annexure.rows,
      meta,
    );
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {downloads.excel && (
        <button type="button" onClick={() => downloadExcel(reportName, annexure, meta)} className={downloadBtn.excel}>
          <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
          Excel
        </button>
      )}
      {downloads.csv && (
        <button type="button" onClick={() => downloadCsv(reportName, annexure, meta)} className={downloadBtn.csv}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          CSV
        </button>
      )}
      {downloads.pdf && (
        <button type="button" onClick={exportPdf} className={downloadBtn.pdf}>
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          PDF
        </button>
      )}
    </div>
  );
}
