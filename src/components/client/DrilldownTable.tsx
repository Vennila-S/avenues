import { useMemo, useState } from "react";
import { ChevronRight, RotateCcw } from "lucide-react";
import { useClient } from "@/components/client/ClientProvider";
import { Card, CardHead, Chip, Table, Td } from "@/components/client/ui";
import { CATEGORY_LABEL, num, pct } from "@/lib/client-model";
import { cn } from "@/lib/utils";

const LEVELS = [
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "institution", label: "Institution" },
];

export function DrilldownTable({ title = "Drill-down by district, block and institution" }) {
  const { model, filters, update, clear } = useClient();
  const [level, setLevel] = useState("district");

  const rows = useMemo(() => {
    const institutions = model.institutions.filter((row) => {
      if (filters.district && row.district !== filters.district) return false;
      if (filters.block && row.block !== filters.block) return false;
      return true;
    });

    if (level === "institution") {
      return institutions.map((row) => ({
        key: row.name,
        label: row.name,
        meta: `${CATEGORY_LABEL[row.category] || row.category} · ${row.block}`,
        institutions: 1,
        registered: row.students,
        verified: row.verified,
        assessed: row.assessed,
        counselled: row.counselled,
        filter: { institution: row.name },
      }));
    }

    const map = new Map();
    institutions.forEach((row) => {
      const key = row[level] || "Not recorded";
      if (!map.has(key)) {
        map.set(key, {
          key,
          label: key,
          meta: level === "block" ? row.district : "District",
          institutions: 0,
          registered: 0,
          verified: 0,
          assessed: 0,
          counselled: 0,
          filter: level === "district" ? { district: key } : { block: key },
        });
      }
      const acc = map.get(key);
      acc.institutions += 1;
      acc.registered += row.students;
      acc.verified += row.verified;
      acc.assessed += row.assessed;
      acc.counselled += row.counselled;
    });
    return [...map.values()].sort((a, b) => b.verified - a.verified);
  }, [model.institutions, level, filters.district, filters.block]);

  const activePath = [filters.district, filters.block, filters.institution].filter(Boolean);

  return (
    <Card>
      <CardHead
        eyebrow="Drill-down"
        title={title}
        description="Move from the overall programme to district, block and institution. Selecting a row applies it as a filter across every dashboard."
        action={
          <div className="flex items-center gap-1.5">
            {LEVELS.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setLevel(option.key)}
                className={cn(
                  "rounded px-2 py-0.5 text-[10.5px] font-medium transition-colors",
                  level === option.key ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5 border-b border-border/70 px-4 py-2 text-[10.5px] text-muted-foreground">
        <span className="font-semibold uppercase tracking-[0.12em]">Programme</span>
        {activePath.map((value) => (
          <span key={value} className="inline-flex items-center gap-1">
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <Chip tone="ember">{value}</Chip>
          </span>
        ))}
        {activePath.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="ml-auto inline-flex items-center gap-1 text-[10px] font-medium text-primary hover:underline"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset drill-down
          </button>
        )}
      </div>

      <Table head={["Location", "Institutions", "Registered", "Verified", "Assessment", "Counselling"]}>
        {rows.map((row) => (
          <tr
            key={row.key}
            onClick={() => update(row.filter)}
            className="cursor-pointer transition-colors hover:bg-secondary/50"
          >
            <Td>
              <span className="block font-medium">{row.label}</span>
              <span className="block text-[10px] text-muted-foreground">{row.meta}</span>
            </Td>
            <Td align="right">{num(row.institutions)}</Td>
            <Td align="right">{num(row.registered)}</Td>
            <Td align="right">{num(row.verified)}</Td>
            <Td align="right">{pct(row.assessed, row.verified)}%</Td>
            <Td align="right">{pct(row.counselled, row.verified)}%</Td>
          </tr>
        ))}
        {rows.length === 0 && (
          <tr>
            <Td className="py-6 text-center text-muted-foreground">No institutions match the selected filters.</Td>
          </tr>
        )}
      </Table>
      <p className="px-4 py-2 text-[10px] text-muted-foreground">
        Institution-level rows show aggregate counts and operational progress only. Identification documents and
        verification evidence are never exposed to the client role.
      </p>
    </Card>
  );
}