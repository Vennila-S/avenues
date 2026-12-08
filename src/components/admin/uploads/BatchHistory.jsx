import { useState } from "react";
import { Download } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { BATCH_LABEL, BATCH_TONE } from "@/components/admin/bits";
import { Card, CardHead, Chip, Empty, btn } from "@/components/client/ui";
import { downloadCsv } from "@/lib/client-export";
import { formatDate, formatDateTime } from "@/lib/format";

const ERROR_COLUMNS = [
  { key: "row", label: "Row number" },
  { key: "field", label: "Field" },
  { key: "value", label: "Uploaded value" },
  { key: "message", label: "Validation message" },
];

function parseErrors(summary) {
  if (!summary) return [];
  try {
    const parsed = JSON.parse(summary);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function downloadErrors(batch) {
  const rows = parseErrors(batch.error_summary);
  downloadCsv(
    "Import errors",
    { name: "Rejected rows", level: "Row", columns: ERROR_COLUMNS, rows },
    [
      ["Batch", batch.batch_id],
      ["File", batch.file_name],
      ["Uploaded", formatDateTime(batch.uploaded_at)],
      ["Rejected rows", String(rows.length)],
    ],
  );
}

function downloadSummary(batch) {
  downloadCsv(
    "Import summary",
    {
      name: "Batch summary",
      level: "Batch",
      columns: [
        { key: "metric", label: "Metric" },
        { key: "value", label: "Value" },
      ],
      rows: [
        { metric: "Batch ID", value: batch.batch_id },
        { metric: "File name", value: batch.file_name },
        { metric: "Uploaded by", value: batch.uploaded_by },
        { metric: "Uploaded at", value: formatDateTime(batch.uploaded_at) },
        { metric: "Total records", value: batch.total },
        { metric: "Successfully imported", value: batch.imported },
        { metric: "Skipped", value: batch.skipped },
        { metric: "Failed", value: batch.failed },
        { metric: "Duplicate warnings", value: batch.duplicates },
        { metric: "Held for review", value: batch.review },
        { metric: "Import status", value: BATCH_LABEL[batch.status] || batch.status },
      ],
    },
    [["Generated", new Date().toLocaleString("en-IN", { hour12: false })]],
  );
}

export function BatchHistory() {
  const { dataset } = useAdmin();
  const [openId, setOpenId] = useState(null);

  return (
    <Card>
      <CardHead
        eyebrow="Bulk upload history"
        title="Import batches"
        description="Every upload keeps its file, counts and validation outcome. A failed batch can be corrected and uploaded again."
      />
      {dataset.batches.length === 0 ? (
        <div className="px-4 py-4">
          <Empty
            title="No bulk upload batches are available."
            description="Upload a CSV or Excel file to compile student data. Each batch is recorded here with its validation outcome."
          />
        </div>
      ) : (
        <ul className="divide-y divide-border/60">
          {dataset.batches.map((batch) => {
            const errors = parseErrors(batch.error_summary);
            return (
              <li key={batch.id} className="px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium">
                      {batch.batch_id} · {batch.file_name}
                    </p>
                    <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">
                      {batch.uploaded_by} · {batch.uploaded_at ? formatDate(batch.uploaded_at, "d MMM yyyy") : "—"} · {batch.total} records ·{" "}
                      {batch.imported} imported · {batch.failed} failed · {batch.duplicates} duplicate warnings
                    </p>
                  </div>
                  <Chip tone={BATCH_TONE[batch.status]}>{BATCH_LABEL[batch.status]}</Chip>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOpenId(openId === batch.id ? null : batch.id)}
                    className="rounded-md border border-border px-2 py-0.5 text-[10px] font-medium hover:text-primary"
                  >
                    {openId === batch.id ? "Hide batch" : "View batch"}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadErrors(batch)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-[10px] font-medium hover:text-primary"
                  >
                    <Download className="h-2.5 w-2.5" aria-hidden="true" /> Error report
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadSummary(batch)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-[10px] font-medium hover:text-primary"
                  >
                    <Download className="h-2.5 w-2.5" aria-hidden="true" /> Import summary
                  </button>
                </div>

                {openId === batch.id && (
                  <div className="mt-2 rounded-md border border-border bg-secondary/30 px-2.5 py-2">
                    <p className="text-[10.5px] leading-snug text-muted-foreground">{batch.notes}</p>
                    {errors.length === 0 ? (
                      <p className="mt-1 text-[10.5px] text-muted-foreground">No rejected rows are recorded for this batch.</p>
                    ) : (
                      <ul className="mt-1.5 max-h-[200px] space-y-1 overflow-y-auto">
                        {errors.slice(0, 40).map((row, index) => (
                          <li key={`${row.row}-${index}`} className="text-[10.5px]">
                            <span className="font-medium">Row {row.row}</span> · {row.field} · {row.value || "blank"} — {row.message}
                          </li>
                        ))}
                      </ul>
                    )}
                    <button type="button" onClick={() => downloadErrors(batch)} className={`${btn.ghost} mt-1.5`}>
                      Download the full error report
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-snug text-muted-foreground">
        Original uploads are retained for the programme retention period. Imported records are never overwritten by a later
        batch; conflicting references are skipped and reported.
      </p>
    </Card>
  );
}