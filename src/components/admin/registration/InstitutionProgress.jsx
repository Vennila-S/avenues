import { Link } from "@/lib/router";
import { useAdmin } from "@/components/admin/AdminProvider";
import { Bar, Card, CardHead } from "@/components/client/ui";
import { institutionProgress } from "@/lib/admin-model";

export function InstitutionProgress() {
  const { students, filters, update } = useAdmin();
  const rows = institutionProgress(students);

  return (
    <Card>
      <CardHead
        eyebrow="Institution-wise progress"
        title="Registration and verification by institution"
        description="Open an institution to see the student records behind these totals."
        action={
          filters.institution ? (
            <button
              type="button"
              onClick={() => update({ institution: "" })}
              className="text-[10.5px] font-semibold text-primary hover:underline"
            >
              Clear institution filter
            </button>
          ) : null
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left" style={{ minWidth: 940 }}>
          <thead>
            <tr>
              {["Institution", "Block", "Registered", "Verified", "Pending", "Returned", "Data issues", "Verified %"].map((label) => (
                <th
                  key={label}
                  className="whitespace-nowrap border-b border-border px-3 py-2 text-[9.5px] font-semibold uppercase tracking-[0.13em] text-muted-foreground"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.institution} className="hover:bg-secondary/40">
                <td className="border-b border-border/60 px-3 py-2 text-[11.5px]">
                  <button
                    type="button"
                    onClick={() => update({ institution: row.institution })}
                    className="text-left font-medium hover:text-primary"
                  >
                    {row.institution}
                  </button>
                </td>
                <td className="border-b border-border/60 px-3 py-2 text-[11px]">{row.block}</td>
                <td className="border-b border-border/60 px-3 py-2 text-right text-[11px] tabular-nums">{row.registered}</td>
                <td className="border-b border-border/60 px-3 py-2 text-right text-[11px] tabular-nums">{row.verified}</td>
                <td className="border-b border-border/60 px-3 py-2 text-right text-[11px] tabular-nums">{row.pending}</td>
                <td className="border-b border-border/60 px-3 py-2 text-right text-[11px] tabular-nums">{row.returned}</td>
                <td className="border-b border-border/60 px-3 py-2 text-right text-[11px] tabular-nums">{row.review}</td>
                <td className="border-b border-border/60 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <Bar value={row.progress} tone="positive" className="w-16" />
                    <span className="text-[10.5px] tabular-nums text-muted-foreground">{row.progress}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-snug text-muted-foreground">
        {filters.institution ? `Filtered to ${filters.institution}. ` : ""}
        Verified counts come from M&E verification records. The Admin cannot verify a student or add one to the Programme Base.
      </p>
    </Card>
  );
}