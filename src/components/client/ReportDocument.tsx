import { Link } from "@/lib/router";
import { ArrowLeft, Printer, ShieldCheck } from "lucide-react";
import { annexuresForReport, reportSummaryRows } from "@/lib/client-reports";
import { filtersSummary, num, prettyDateTime } from "@/lib/client-model";
import { btn } from "@/components/client/ui";

export function ReportDocument({ report, model }) {
  const annexures = annexuresForReport(report, model);
  const summary = reportSummaryRows(model);
  const period = model.meta.period;

  return (
    <div className="mx-auto w-full max-w-[900px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link to="/client/reports" className={btn.outline}>
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to reports
        </Link>
        <button type="button" onClick={() => window.print()} className={btn.primary}>
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print / save as PDF
        </button>
      </div>

      <article className="rounded-xl border border-border bg-card px-6 py-7 print:rounded-none print:border-0 print:px-0 print:py-0">
        <header className="border-b border-border pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.24em] text-primary">Avenues · EKH-IYEP</p>
              <h1 className="mt-1.5 font-heading text-[24px] font-semibold leading-tight tracking-tight">{report.name}</h1>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                East Khasi Hills District Integrated Youth Empowerment Programme
              </p>
            </div>
            <div className="text-right text-[10px] leading-relaxed text-muted-foreground">
              <p className="font-semibold uppercase tracking-[0.14em] text-foreground">Reporting period</p>
              <p>{period.label}</p>
              <p className="mt-1">{period.from && period.to ? `${period.from} to ${period.to}` : "Full programme period"}</p>
            </div>
          </div>

          <dl className="mt-4 grid gap-x-6 gap-y-1.5 text-[10.5px] sm:grid-cols-2">
            <div className="flex gap-2">
              <dt className="w-[112px] shrink-0 text-muted-foreground">Applied filters</dt>
              <dd className="font-medium">{filtersSummary(model.meta.filters, period)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-[112px] shrink-0 text-muted-foreground">Generated</dt>
              <dd className="font-medium">{prettyDateTime(new Date().toISOString())}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-[112px] shrink-0 text-muted-foreground">Data last updated</dt>
              <dd className="font-medium">{prettyDateTime(model.meta.generatedAt)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-[112px] shrink-0 text-muted-foreground">Data source</dt>
              <dd className="font-medium">EKH-IYEP programme dataset</dd>
            </div>
          </dl>
        </header>

        <section className="mt-5">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Programme summary</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {summary.map((row) => (
              <div key={row.indicator} className="rounded-lg border border-border px-3 py-2.5">
                <p className="text-[8.5px] font-semibold uppercase leading-tight tracking-[0.12em] text-muted-foreground">
                  {row.indicator}
                </p>
                <p className="mt-1 font-heading text-[19px] font-semibold leading-none tabular-nums">{row.value}</p>
                <p className="mt-1 text-[9.5px] text-muted-foreground">
                  {row.percent !== "—" ? `${row.percent} of ${row.denominator}` : `Denominator ${row.denominator}`}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Data annexures ({annexures.length})
          </h2>
          <p className="mt-1 text-[10.5px] leading-relaxed text-muted-foreground">
            Every figure above is supported by the records below. The same annexures are available as an Excel workbook
            and as CSV files from the Reports workspace.
          </p>

          <div className="mt-3 space-y-5">
            {annexures.map((annexure, index) => (
              <div key={annexure.key} className="break-inside-avoid">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-1">
                  <h3 className="font-heading text-[12.5px] font-semibold">
                    {index + 1}. {annexure.name}
                  </h3>
                  <p className="text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
                    {annexure.level} level · {num(annexure.rows.length)} rows
                  </p>
                </div>
                <p className="mt-1 text-[10px] leading-snug text-muted-foreground">{annexure.description}</p>
                <div className="mt-1.5 overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr>
                        {annexure.columns.map((column) => (
                          <th
                            key={column.key}
                            className="whitespace-nowrap border-b border-border px-2 py-1 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                          >
                            {column.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {annexure.rows.slice(0, 40).map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {annexure.columns.map((column) => (
                            <td key={column.key} className="border-b border-border/50 px-2 py-1 text-[9.5px]">
                              {row[column.key] ?? "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {annexure.rows.length > 40 && (
                  <p className="mt-1 text-[9px] text-muted-foreground">
                    Showing the first 40 of {num(annexure.rows.length)} rows. The complete annexure is available in the
                    downloadable workbook.
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-6 border-t border-border pt-3">
          <p className="flex items-start gap-1.5 text-[9.5px] leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            Aggregate programme data only. This report contains no counselling notes, no raw assessment responses and no
            student personal identifiers. Figures reconcile with the client dashboards for the same filters and reporting
            period.
          </p>
          <div className="mt-4 grid gap-4 text-[9.5px] text-muted-foreground sm:grid-cols-2">
            <p>Prepared for: Avenues · EKH-IYEP client representative</p>
            <p>Reviewed by: ______________________________</p>
          </div>
        </footer>
      </article>
    </div>
  );
}