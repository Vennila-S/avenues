import { Card, CardHead } from "@/components/client/ui";
import { ReportTable } from "@/components/admin/reports/ReportTable";

export function ReportPreview({ report, rows, meta }) {
  return (
    <Card>
      <CardHead eyebrow="Report preview" title={report.name} />
      <dl className="grid gap-x-4 gap-y-1 border-b border-border/70 px-4 py-2 sm:grid-cols-2">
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
    </Card>
  );
}
