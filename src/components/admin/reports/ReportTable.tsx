import { CardTable } from "@/components/common/CardTable";
import { cn } from "@/lib/utils";

export function ReportTable({ columns, rows, limit = 150 }) {
  const visible = rows.slice(0, limit);

  if (rows.length === 0) {
    return (
      <div className="avenues-empty-inset py-8 text-[11.5px] text-muted-foreground">
        No records match the selected filters for this report.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <CardTable minWidth={680}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={cn(column.align === "right" && "!text-right")}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((row, index) => (
            <tr key={index}>
              {columns.map((column) => (
                <td key={column.key} className={cn(column.align === "right" && "text-right tabular-nums")}>
                  {row[column.key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </CardTable>
      {rows.length > visible.length ? (
        <p className="text-[10px] text-muted-foreground">
          Showing the first {visible.length} of {rows.length} rows. Download the report for the full dataset.
        </p>
      ) : null}
    </div>
  );
}
