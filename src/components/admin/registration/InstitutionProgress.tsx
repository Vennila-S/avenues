import { useAdmin } from "@/components/admin/AdminProvider";
import { CardTable } from "@/components/common/CardTable";
import { Bar, Card, CardHead } from "@/components/client/ui";
import { institutionProgress } from "@/lib/admin-model";

const RIGHT = new Set(["Registered", "Verified", "Pending", "Returned", "Data issues"]);

export function InstitutionProgress() {
  const { students, filters, update } = useAdmin();
  const rows = institutionProgress(students);

  return (
    <Card>
      <CardHead
        eyebrow="Institution-wise progress"
        title="Registration and verification by institution"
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
      <div className="px-3 py-3 sm:px-4">
        <CardTable minWidth={940}>
          <thead>
            <tr>
              {["Institution", "Block", "Registered", "Verified", "Pending", "Returned", "Data issues", "Verified %"].map(
                (label) => (
                  <th key={label} className={RIGHT.has(label) ? "!text-right" : undefined}>
                    {label}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.institution}>
                <td>
                  <button
                    type="button"
                    onClick={() => update({ institution: row.institution })}
                    className="text-left font-semibold text-[#4A2410] hover:text-primary"
                  >
                    {row.institution}
                  </button>
                </td>
                <td>{row.block}</td>
                <td className="text-right tabular-nums">{row.registered}</td>
                <td className="text-right tabular-nums">{row.verified}</td>
                <td className="text-right tabular-nums">{row.pending}</td>
                <td className="text-right tabular-nums">{row.returned}</td>
                <td className="text-right tabular-nums">{row.review}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <Bar value={row.progress} tone="positive" className="w-16" />
                    <span className="text-[10.5px] tabular-nums text-muted-foreground">{row.progress}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </CardTable>
      </div>
      <p className="border-t border-[#B35D2D]/20 px-4 py-2 text-[10px] leading-snug text-muted-foreground">
        {filters.institution ? `Filtered to ${filters.institution}. ` : ""}
        Verified counts come from M&E verification records. The Admin cannot verify a student or add one to the Programme Base.
      </p>
    </Card>
  );
}
