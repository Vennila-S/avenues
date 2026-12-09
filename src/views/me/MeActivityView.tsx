"use client";

import { useMemo, useState } from "react";
import { Download, FileClock } from "lucide-react";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf } from "@/lib/reportExports";
import { formatDateTime } from "@/lib/format";

export default function MeActivityView() {
  const { meAudit } = useMe();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...meAudit]
      .filter((entry: any) => {
        const d = String(entry.at || "").slice(0, 10);
        const qOk =
          !q ||
          `${entry.action} ${entry.student_name} ${entry.student_ref} ${entry.detail} ${entry.by} ${entry.document}`
            .toLowerCase()
            .includes(q);
        const st = entry.status || (entry.action.includes("Verified") ? "verified" : entry.action.includes("Return") ? "returned" : "recorded");
        const sOk = statusFilter === "all" || st === statusFilter;
        const fOk = !dateFrom || d >= dateFrom;
        const tOk = !dateTo || d <= dateTo;
        return qOk && sOk && fOk && tOk;
      })
      .sort((a: any, b: any) => {
        const factor = sortDir === "asc" ? 1 : -1;
        return String(a.at || "").localeCompare(String(b.at || "")) * factor;
      });
  }, [meAudit, query, statusFilter, dateFrom, dateTo, sortDir]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const cols = [
    { key: "at", label: "Date & Time" },
    { key: "action", label: "Action" },
    { key: "student_ref", label: "Record Reference" },
    { key: "student_name", label: "Student / Batch" },
    { key: "by", label: "Performed By" },
    { key: "status", label: "Status" },
    { key: "detail", label: "Relevant Details" },
  ];

  const exportRows = filtered.map((e: any) => ({
    at: formatDateTime(e.at),
    action: e.action,
    student_ref: e.student_ref,
    student_name: e.student_name,
    by: e.by,
    status: e.status || "recorded",
    detail: `${e.detail} (Doc: ${e.document || "—"})`,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="M&E · Audit & review trail"
        title="Verification review history"
        description="Chronological log of M&E document uploads, verifications into Programme Base, returned records, resubmissions and bulk imports."
        actions={
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="outline" onClick={() => downloadTableCsv("me-verification-history", cols, exportRows)}>
              <Download className="mr-1 h-3.5 w-3.5" /> CSV
            </Button>
            <Button size="sm" variant="outline" onClick={() => downloadTableExcel("me-verification-history", "M&E Review History", cols, exportRows)}>
              Excel
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => downloadTablePdf("me-verification-history", "M&E Verification Review History", "Filtered audit log", cols, exportRows)}
            >
              PDF
            </Button>
          </div>
        }
      />

      <SectionCard title={`Review decisions (${filtered.length})`} description="Every action updates the shared platform audit trail">
        <div className="space-y-4">
          <FilterBar
            searchValue={query}
            onSearchChange={(v) => { setQuery(v); setPage(1); }}
            searchPlaceholder="Search student, ref, document or reviewer…"
            selects={[
              {
                key: "status",
                label: "Status",
                value: statusFilter,
                onChange: (v) => { setStatusFilter(v); setPage(1); },
                options: [
                  { value: "verified", label: "Verified" },
                  { value: "returned", label: "Returned" },
                  { value: "resubmitted", label: "Resubmitted" },
                  { value: "rejected", label: "Rejected" },
                  { value: "exception", label: "Exception" },
                  { value: "pending_verification", label: "Pending Verification" },
                ],
              },
            ]}
            dateRange={{
              from: dateFrom,
              to: dateTo,
              onFromChange: (v) => { setDateFrom(v); setPage(1); },
              onToChange: (v) => { setDateTo(v); setPage(1); },
            }}
            sort={{
              value: "at",
              dir: sortDir,
              options: [{ value: "at", label: "Timestamp" }],
              onChange: () => {},
              onToggleDir: () => setSortDir((d) => (d === "asc" ? "desc" : "asc")),
            }}
            onClearAll={() => {
              setQuery("");
              setStatusFilter("all");
              setDateFrom("");
              setDateTo("");
              setPage(1);
            }}
            filteredCount={filtered.length}
            totalCount={meAudit.length}
          />

          {paged.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No M&amp;E review decisions match your filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="py-2.5">Date &amp; time</th>
                    <th>Action</th>
                    <th>Record ref</th>
                    <th>Student / Batch</th>
                    <th>ID Document</th>
                    <th>Performed by</th>
                    <th>Details / Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((entry: any) => (
                    <tr key={entry.id} className="border-b last:border-0">
                      <td className="py-3 text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <FileClock className="h-3 w-3" /> {formatDateTime(entry.at)}
                        </span>
                      </td>
                      <td>
                        <Badge variant={entry.action.includes("Verified") ? "default" : entry.action.includes("Exception") ? "destructive" : "secondary"}>
                          {entry.action}
                        </Badge>
                      </td>
                      <td className="font-mono text-[11px]">{entry.student_ref}</td>
                      <td className="font-medium">{entry.student_name}</td>
                      <td className="font-mono text-[11px]">{entry.document}</td>
                      <td>{entry.by}</td>
                      <td className="text-muted-foreground">{entry.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </SectionCard>
    </div>
  );
}
