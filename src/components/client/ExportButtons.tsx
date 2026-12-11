import { useClient } from "@/components/client/ClientProvider";
import { DownloadFormatBar } from "@/components/common/DownloadFormatBar";
import { annexureMeta, downloadCsv, downloadExcel } from "@/lib/client-export";
import { filtersSummary } from "@/lib/client-model";
import { buildAnnexure } from "@/lib/client-reports";
import { downloadTablePdf } from "@/lib/reportExports";

export function ExportButtons({ annexureKey, reportName, className, showLabel = true }) {
  const { model } = useClient();
  const annexure = buildAnnexure(annexureKey, model);
  const downloads = model.permissions?.downloads || {};
  if (!annexure || (!downloads.pdf && !downloads.excel && !downloads.csv)) return null;

  const filtersText = filtersSummary(model.meta.filters, model.meta.period);
  const meta = annexureMeta({ name: reportName, filtersSummary: filtersText }, annexure, model);

  return (
    <DownloadFormatBar
      className={className}
      label={showLabel ? reportName : undefined}
      enabled={{ excel: downloads.excel, csv: downloads.csv, pdf: downloads.pdf }}
      onDownload={{
        excel: () => downloadExcel(reportName, annexure, meta),
        csv: () => downloadCsv(reportName, annexure, meta),
        pdf: () =>
          downloadTablePdf(
            reportName,
            reportName,
            annexure.description || filtersText,
            annexure.columns,
            annexure.rows,
            meta,
          ),
      }}
    />
  );
}
