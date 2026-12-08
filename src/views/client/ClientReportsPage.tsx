"use client";

import { useMemo, useState } from "react";
import { useNavigate } from "@/lib/router";
import { AlertTriangle, CheckCircle2, ChevronDown, Download, FileSpreadsheet, FileText, Loader2, Lock } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { useClient } from "@/components/client/ClientProvider";
import { Card, CardHead, Chip, Empty, Note, PageTitle, Table, Td, btn } from "@/components/client/ui";
import { annexureMeta, downloadCsv, downloadMetadata, downloadWorkbook } from "@/lib/client-export";
import { filtersSummary, num, prettyDateTime } from "@/lib/client-model";
import { REPORTS, REPORT_CATEGORIES, annexuresForReport } from "@/lib/client-reports";
import { cn } from "@/lib/utils";

function ClientReportsPage() {
  const { model } = useClient();
  const navigate = useNavigate();
  const history = useCollection(
    () => base44.entities.ClientReportLog.list({ sort: "-created_date", limit: 20 }),
    [],
  );
  const [category, setCategory] = useState("all");
  const [statuses, setStatuses] = useState({});
  const [expanded, setExpanded] = useState("");

  const reports = useMemo(
    () => (category === "all" ? REPORTS : REPORTS.filter((report) => report.category === category)),
    [category],
  );
  const featured = REPORTS.find((report) => report.featured);
  const filtersText = filtersSummary(model.meta.filters, model.meta.period);

  const logReport = (report, status) => {
    base44.entities.ClientReportLog
      .create({
        report_key: report.key,
        report_name: report.name,
        category: report.category,
        period_label: model.meta.period.label,
        filters_summary: filtersText,
        formats: status === "restricted" ? "" : "PDF, Excel, CSV",
        record_count: model.registration.base,
        annexure_count: report.annexures.length,
        status,
        organisation: "Avenues · EKH-IYEP",
      })
      .then(() => history.refresh())
      .catch(() => {});
  };

  const generate = (report) => {
    if (report.restricted) {
      setStatuses((current) => ({ ...current, [report.key]: "restricted" }));
      logReport(report, "restricted");
      return;
    }
    setStatuses((current) => ({ ...current, [report.key]: "preparing" }));
    window.setTimeout(() => {
      setStatuses((current) => ({ ...current, [report.key]: "ready" }));
      logReport(report, "prepared");
    }, 900);
  };

  const downloadExcel = (report) => {
    const annexures = annexuresForReport(report, model);
    if (!annexures.length) return;
    downloadWorkbook(report.name, annexures, (annexure) =>
      annexureMeta({ name: report.name, filtersSummary: filtersText }, annexure, model),
    );
    logReport(report, "downloaded");
  };

  const downloadCsvBundle = (report) => {
    const annexures = annexuresForReport(report, model);
    annexures.forEach((annexure, index) => {
      window.setTimeout(
        () =>
          downloadCsv(
            report.name,
            annexure,
            annexureMeta({ name: report.name, filtersSummary: filtersText }, annexure, model),
          ),
        index * 320,
      );
    });
    logReport(report, "downloaded");
  };

  // Full package: the workbook of annexures, every CSV dataset and the report
  // metadata sheet. The PDF is produced from the report preview.
  const downloadPackage = (report) => {
    const annexures = annexuresForReport(report, model);
    if (!annexures.length) return;
    const metaFor = (annexure) => annexureMeta({ name: report.name, filtersSummary: filtersText }, annexure, model);
    downloadWorkbook(report.name, annexures, metaFor);
    annexures.forEach((annexure, index) => {
      window.setTimeout(() => downloadCsv(report.name, annexure, metaFor(annexure)), (index + 1) * 320);
    });
    window.setTimeout(() => downloadMetadata(report, annexures, model, filtersText), (annexures.length + 1) * 320);
    logReport(report, "downloaded");
  };

  const downloads = model.permissions?.downloads || {};
  const statusOf = (report) => statuses[report.key] || "idle";

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Reports & downloads"
        title="Reports, annexures and download history"
        description="Every report is generated from the same filtered dataset as the dashboards. Each one ships with its supporting data annexures in Excel and CSV."
        actions={
          <Chip tone="info">
            {model.meta.period.label} · {num(model.registration.base)} registration records
          </Chip>
        }
      />

      {featured && (
        <Card className="overflow-hidden border-primary/30">
          <div className="grid gap-4 px-5 py-4 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.22em] text-primary">Flagship report</p>
              <h2 className="mt-1 font-heading text-[19px] font-semibold tracking-tight">{featured.name}</h2>
              <p className="mt-1.5 max-w-xl text-[11.5px] leading-relaxed text-muted-foreground">{featured.description}</p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Chip tone="positive">{featured.annexures.length} data annexures</Chip>
                <Chip tone="neutral">PDF · Excel · CSV</Chip>
                <Chip tone="info">{model.meta.period.label}</Chip>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => generate(featured)} className={btn.primary}>
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Generate report
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ to: "/client/report-preview", search: { report: featured.key } })}
                  className={btn.outline}
                >
                  Preview report
                </button>
              </div>
              {statusOf(featured) === "preparing" && (
                <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  Your report is being prepared using the selected reporting filters.
                </p>
              )}
              {statusOf(featured) === "ready" && (
                <p className="mt-2 flex items-center gap-1.5 text-[10.5px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Your report and supporting data annexures are ready.
                </p>
              )}
            </div>

            <div className="rounded-lg border border-border bg-secondary/30 px-3.5 py-3">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Report contents</p>
              <ul className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                {[
                  "Programme overview and verified Programme Base",
                  "Participation by geography, institution, class and cohort",
                  "Assessment completion and profile distributions",
                  "Counselling delivery and student engagement",
                  "Career pathway progress and recorded outcomes",
                ].map((line) => (
                  <li key={line} className="flex gap-1.5">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
                    {line}
                  </li>
                ))}
              </ul>
              <p className="mt-2 border-t border-border pt-2 text-[10px] leading-snug text-muted-foreground">
                Aggregate only — no counselling notes, raw assessment responses or personal identifiers.
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {REPORT_CATEGORIES.map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => setCategory(option.key)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition-colors",
              category === option.key
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {reports.map((report) => {
          const status = statusOf(report);
          const annexures = report.restricted ? [] : annexuresForReport(report, model);
          return (
            <Card key={report.key} className={cn("flex flex-col", report.restricted && "border-dashed")}>
              <div className="flex flex-1 flex-col px-4 py-3.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-heading text-[13.5px] font-semibold leading-snug">{report.name}</h3>
                  {report.restricted ? <Chip tone="caution">Restricted</Chip> : <Chip tone="neutral">{annexures.length} annexures</Chip>}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{report.description}</p>

                {status === "restricted" ? (
                  <div className="mt-2.5 flex items-start gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-[10.5px] leading-snug text-amber-800">
                    <Lock className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                    This information is restricted and is not available under your current programme access permissions.
                    Request the identifiable student-level permission from the programme administrator.
                  </div>
                ) : status === "preparing" ? (
                  <p className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    Preparing report and data annexures…
                  </p>
                ) : status === "ready" ? (
                  <p className="mt-2.5 flex items-center gap-1.5 text-[10.5px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Ready — report and annexures generated.
                  </p>
                ) : (
                  <p className="mt-2.5 text-[10px] text-muted-foreground">Not yet generated for this period.</p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => generate(report)}
                    className={report.restricted ? btn.outline : btn.primary}
                  >
                    <FileText className="h-3 w-3" aria-hidden="true" />
                    {status === "ready" ? "Regenerate" : "Generate"}
                  </button>
                  {!report.restricted && status === "ready" && (
                    <>
                      {downloads.pdf && (
                        <button
                          type="button"
                          onClick={() => navigate({ to: "/client/report-preview", search: { report: report.key } })}
                          className={btn.outline}
                        >
                          PDF
                        </button>
                      )}
                      {downloads.excel && (
                        <button type="button" onClick={() => downloadExcel(report)} className={btn.outline}>
                          <FileSpreadsheet className="h-3 w-3" aria-hidden="true" />
                          Excel
                        </button>
                      )}
                      {downloads.csv && (
                        <button type="button" onClick={() => downloadCsvBundle(report)} className={btn.outline}>
                          <Download className="h-3 w-3" aria-hidden="true" />
                          CSV
                        </button>
                      )}
                      {downloads.package && (
                        <button type="button" onClick={() => downloadPackage(report)} className={btn.primary}>
                          <Download className="h-3 w-3" aria-hidden="true" />
                          Download report + data
                        </button>
                      )}
                    </>
                  )}
                </div>

                {!report.restricted && annexures.length > 0 && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => setExpanded(expanded === report.key ? "" : report.key)}
                      className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-primary"
                    >
                      <ChevronDown
                        className={cn("h-3 w-3 transition-transform", expanded === report.key && "rotate-180")}
                        aria-hidden="true"
                      />
                      Data annexures behind this report
                    </button>
                    {expanded === report.key && (
                      <ul className="mt-1.5 space-y-1 rounded-md border border-border bg-secondary/30 px-2.5 py-2">
                        {annexures.map((annexure) => (
                          <li key={annexure.key} className="flex items-center justify-between gap-2 text-[10.5px]">
                            <span className="min-w-0 truncate text-muted-foreground">{annexure.name}</span>
                            <span className="shrink-0 tabular-nums text-muted-foreground">{annexure.rows.length} rows</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHead
          eyebrow="Audit trail"
          title="Generated report history"
          description="Report generation and download events recorded for authorised audit review."
          action={
            <button type="button" onClick={history.refresh} className={btn.ghost}>
              Refresh
            </button>
          }
        />
        {history.loading ? (
          <p className="px-4 py-6 text-center text-[11.5px] text-muted-foreground">Loading download history…</p>
        ) : history.items.length === 0 ? (
          <div className="px-4 py-4">
            <Empty title="No reports generated yet" description="Generate a report to create the first audit entry for this period." />
          </div>
        ) : (
          <Table head={["Report", "Reporting period", "Filters", "Formats", "Status", "Generated"]} minWidth={760}>
            {history.items.map((entry) => (
              <tr key={entry.id}>
                <Td className="font-medium">{entry.report_name}</Td>
                <Td className="text-muted-foreground">{entry.period_label}</Td>
                <Td className="max-w-[240px] truncate text-muted-foreground">{entry.filters_summary}</Td>
                <Td className="text-muted-foreground">{entry.formats || "—"}</Td>
                <Td>
                  <Chip tone={entry.status === "downloaded" ? "positive" : entry.status === "restricted" ? "caution" : "info"}>
                    {entry.status}
                  </Chip>
                </Td>
                <Td className="whitespace-nowrap text-muted-foreground">{prettyDateTime(entry.created_date)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Note tone="caution" title="Access restrictions" icon={AlertTriangle}>
        Reports containing identifiable student-level data require an additional permission that is not assigned to this
        account. Default client reports contain aggregate or appropriately anonymised operational information only.
      </Note>
    </div>
  );
}

export default ClientReportsPage;
