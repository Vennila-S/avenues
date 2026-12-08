import { Download, FileSpreadsheet } from "lucide-react";
import { useClient } from "@/components/client/ClientProvider";
import { btn } from "@/components/client/ui";
import { annexureMeta, downloadCsv, downloadExcel } from "@/lib/client-export";
import { filtersSummary } from "@/lib/client-model";
import { cn } from "@/lib/utils";

// Downloads an arbitrary table from the current, already-filtered model, so the
// file always reconciles with what is on screen. Hidden entirely when the
// account holds no export permission.
export function DataDownload({ name, description, columns, rows, className }) {
  const { model } = useClient();
  const downloads = model.permissions?.downloads || {};
  if (!downloads.excel && !downloads.csv) {
    return (
      <span className={cn("text-[10.5px] text-muted-foreground", className)}>
        Export not permitted for this account
      </span>
    );
  }

  const annexure = { key: name, name, description: description || name, level: "Programme", columns, rows };
  const meta = annexureMeta(
    { name, filtersSummary: filtersSummary(model.meta.filters, model.meta.period) },
    annexure,
    model,
  );

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      {downloads.excel && (
        <button type="button" onClick={() => downloadExcel(name, annexure, meta)} className={btn.outline}>
          <FileSpreadsheet className="h-3 w-3" aria-hidden="true" />
          Excel
        </button>
      )}
      {downloads.csv && (
        <button type="button" onClick={() => downloadCsv(name, annexure, meta)} className={btn.outline}>
          <Download className="h-3 w-3" aria-hidden="true" />
          CSV
        </button>
      )}
    </div>
  );
}