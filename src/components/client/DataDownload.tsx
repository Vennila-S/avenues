import { useClient } from "@/components/client/ClientProvider";
import { DownloadFormatBar } from "@/components/common/DownloadFormatBar";
import { annexureMeta, downloadCsv, downloadExcel } from "@/lib/client-export";
import { filtersSummary } from "@/lib/client-model";
import { downloadTablePdf } from "@/lib/reportExports";
import { cn } from "@/lib/utils";

// Downloads an arbitrary table from the current, already-filtered model, so the
// file always reconciles with what is on screen. Hidden entirely when the
// account holds no export permission.
export function DataDownload({ name, description, columns, rows, className, showLabel = true }) {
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

  return (
    <DownloadFormatBar
      className={className}
      label={showLabel ? name : undefined}
      enabled={{ excel: downloads.excel, csv: downloads.csv, pdf: downloads.pdf }}
      onDownload={{
        excel: () => downloadExcel(name, annexure, meta),
        csv: () => downloadCsv(name, annexure, meta),
        pdf: () => downloadTablePdf(name, name, description || filtersText, columns, rows, meta),
      }}
    />
  );
}
