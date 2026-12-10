import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { useClient } from "@/components/client/ClientProvider";
import { downloadBtn } from "@/components/client/ui";
import { annexureMeta, downloadCsv, downloadExcel } from "@/lib/client-export";
import { filtersSummary } from "@/lib/client-model";
import { downloadTablePdf } from "@/lib/reportExports";
import { cn } from "@/lib/utils";

// Downloads an arbitrary table from the current, already-filtered model, so the
// file always reconciles with what is on screen. Hidden entirely when the
// account holds no export permission.
export function DataDownload({ name, description, columns, rows, className }) {
  const { model } = useClient();
  const downloads = model.permissions?.downloads || {};
  if (!downloads.pdf && !downloads.excel && !downloads.csv) {
    return (
      <span className={cn("text-[10.5px] text-muted-foreground", className)}>
        Export not permitted for this account
      </span>
    );
  }

  const filtersText = filtersSummary(model.meta.filters, model.meta.period);
  const annexure = { key: name, name, description: description || name, level: "Programme", columns, rows };
  const meta = annexureMeta({ name, filtersSummary: filtersText }, annexure, model);

  const exportPdf = () => {
    downloadTablePdf(name, name, description || filtersText, columns, rows, meta);
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {downloads.excel && (
        <button type="button" onClick={() => downloadExcel(name, annexure, meta)} className={downloadBtn.excel}>
          <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
          Excel
        </button>
      )}
      {downloads.csv && (
        <button type="button" onClick={() => downloadCsv(name, annexure, meta)} className={downloadBtn.csv}>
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
