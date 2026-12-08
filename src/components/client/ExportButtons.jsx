import { Download, FileSpreadsheet } from "lucide-react";
import { useClient } from "@/components/client/ClientProvider";
import { btn } from "@/components/client/ui";
import { annexureMeta, downloadCsv, downloadExcel } from "@/lib/client-export";
import { filtersSummary } from "@/lib/client-model";
import { buildAnnexure } from "@/lib/client-reports";
import { cn } from "@/lib/utils";

export function ExportButtons({ annexureKey, reportName, className }) {
  const { model } = useClient();
  const annexure = buildAnnexure(annexureKey, model);
  const downloads = model.permissions?.downloads || {};
  if (!annexure || (!downloads.excel && !downloads.csv)) return null;

  const meta = annexureMeta(
    { name: reportName, filtersSummary: filtersSummary(model.meta.filters, model.meta.period) },
    annexure,
    model,
  );

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      {downloads.excel && (
        <button type="button" onClick={() => downloadExcel(reportName, annexure, meta)} className={btn.outline}>
          <FileSpreadsheet className="h-3 w-3" aria-hidden="true" />
          Excel
        </button>
      )}
      {downloads.csv && (
        <button type="button" onClick={() => downloadCsv(reportName, annexure, meta)} className={btn.outline}>
          <Download className="h-3 w-3" aria-hidden="true" />
          CSV
        </button>
      )}
    </div>
  );
}