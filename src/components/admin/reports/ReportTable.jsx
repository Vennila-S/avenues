import { cn } from "@/lib/utils";

export function ReportTable({ columns, rows, limit = 150 }) {
  const visible = rows.slice(0, limit);

  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-[11.5px] text-muted-foreground">
        No records match the selected filters for this report.
      </p>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full border-collapse text-left" style={{ minWidth: 680 }}>
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    "whitespace-nowrap border-b border-border px-2.5 py-2 text-[9.5px] font-semibold uppercase tracking-[0.13em] text-muted-foreground",
                    column.align === "right" && "text-right",
                  )}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => (
              <tr key={index} className="hover:bg-secondary/40">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={
                      column.align === "right"
                        ? "border-b border-border/60 px-2.5 py-1.5 text-right text-[11px] tabular-nums"
                        : "border-b border-border/60 px-2.5 py-1.5 text-[11px]"
                    }
                  >
                    {row[column.key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > visible.length ? (
        <p className="mt-1 text-[10px] text-muted-foreground">
          Showing the first {visible.length} of {rows.length} rows. Download the report for the full dataset.
        </p>
      ) : null}
    </div>
  );
}