import { btn } from "@/components/client/ui";
import { ReportTable } from "@/components/admin/reports/ReportTable";

export function ReportPreview({ report, rows, meta, onDownload }) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/70 px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-primary">Report preview</p>
          <h2 className="mt-0.5 font-heading text-[15px] font-semibold">{report.name}</h2>
          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{report.description}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => onDownload("pdf")} className={btn.primary}>
            Generate PDF
          </button>
          <button type="button" onClick={() => onDownload("excel")} className={btn.outline}>
            Excel
          </button>
          <button type="button" onClick={() => onDownload("csv")} className={btn.outline}>
            CSV
          </button>
        </div>
      </div>

      <dl className="grid gap-x-4 gap-y-1 border-b border-border/70 px-3.5 py-2 sm:grid-cols-2">
        {meta.map(([label, value]) => (
          <div key={label} className="flex gap-2 text-[10.5px]">
            <dt className="shrink-0 text-muted-foreground">{label}:</dt>
            <dd className="min-w-0 font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="px-3 py-2.5">
        <ReportTable columns={report.columns} rows={rows} />
      </div>
    </div>
  );
}