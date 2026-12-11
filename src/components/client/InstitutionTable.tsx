import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Search } from "lucide-react";
import { useClient } from "@/components/client/ClientProvider";
import { ExportButtons } from "@/components/client/ExportButtons";
import { Card, CardHead, Chip, Table, Td } from "@/components/client/ui";
import { CATEGORY_LABEL, num } from "@/lib/client-model";
import { cn } from "@/lib/utils";

const COLUMNS = [
  { key: "name", label: "Institution", sortable: true },
  { key: "category", label: "Category", sortable: true },
  { key: "district", label: "District", sortable: true },
  { key: "block", label: "Block", sortable: true },
  { key: "students", label: "Registered", sortable: true, align: "right" },
  { key: "verified", label: "Verified", sortable: true, align: "right" },
  { key: "assessmentRate", label: "Assessment", sortable: true, align: "right" },
  { key: "counsellingRate", label: "Counselling", sortable: true, align: "right" },
  { key: "pathwayRate", label: "Pathway", sortable: true, align: "right" },
  { key: "status", label: "Operational status", sortable: false },
];

const STATUS_TONE = {
  "On track": "positive",
  Progressing: "info",
  "Needs attention": "critical",
  "Awaiting verification": "caution",
};

export function InstitutionTable() {
  const { model } = useClient();
  const [sort, setSort] = useState({ key: "students", dir: "desc" });
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    const filtered = model.institutions.filter(
      (row) =>
        !term ||
        row.name.toLowerCase().includes(term) ||
        row.district.toLowerCase().includes(term) ||
        row.block.toLowerCase().includes(term),
    );
    return [...filtered].sort((a, b) => {
      const left = a[sort.key];
      const right = b[sort.key];
      if (typeof left === "number" && typeof right === "number") {
        return sort.dir === "asc" ? left - right : right - left;
      }
      return sort.dir === "asc"
        ? String(left).localeCompare(String(right))
        : String(right).localeCompare(String(left));
    });
  }, [model.institutions, query, sort]);

  const toggleSort = (key) =>
    setSort((current) => ({ key, dir: current.key === key && current.dir === "desc" ? "asc" : "desc" }));

  return (
    <Card>
      <CardHead
        eyebrow="Institution progress"
        title="Institution-wise operational progress"
        description="Sortable institution table. Export uses exactly the same filtered records as this view."
        action={<ExportButtons annexureKey="institution_participation" reportName="Institution-wise Report" showLabel={false} />}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-2">
        <div className="relative w-full max-w-[260px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter institutions…"
            className="h-8 w-full rounded-md border border-input bg-card pl-8 pr-2 text-[11.5px] focus:outline-none focus:ring-2 focus:ring-ring/30"
            aria-label="Filter institutions"
          />
        </div>
        <p className="text-[10.5px] text-muted-foreground">
          {rows.length} of {model.institutions.length} institutions
        </p>
      </div>

      <Table head={COLUMNS} minWidth={900}>
        {rows.map((row) => (
          <tr key={row.name} className="hover:bg-secondary/40">
            <Td>
              <span className="font-medium">{row.name}</span>
            </Td>
            <Td className="text-muted-foreground">{CATEGORY_LABEL[row.category] || row.category}</Td>
            <Td className="text-muted-foreground">{row.district}</Td>
            <Td className="text-muted-foreground">{row.block}</Td>
            <Td align="right">{num(row.students)}</Td>
            <Td align="right">{num(row.verified)}</Td>
            <Td align="right">{row.assessmentRate}%</Td>
            <Td align="right">{row.counsellingRate}%</Td>
            <Td align="right">{row.pathwayRate}%</Td>
            <Td>
              <Chip tone={STATUS_TONE[row.status] || "neutral"}>{row.status}</Chip>
            </Td>
          </tr>
        ))}
        {rows.length === 0 && (
          <tr>
            <Td className="py-6 text-center text-muted-foreground">No institutions match the selected filters.</Td>
          </tr>
        )}
      </Table>

      <div className="flex flex-wrap items-center gap-1.5 px-4 py-2 text-[10px] text-muted-foreground">
        {COLUMNS.filter((column) => column.sortable).map((column) => (
          <button
            key={column.key}
            type="button"
            onClick={() => toggleSort(column.key)}
            className={cn(
              "inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 hover:bg-secondary",
              sort.key === column.key && "bg-secondary text-foreground",
            )}
          >
            {column.label}
            {sort.key === column.key && (sort.dir === "asc" ? <ArrowUp className="h-2.5 w-2.5" /> : <ArrowDown className="h-2.5 w-2.5" />)}
          </button>
        ))}
      </div>
    </Card>
  );
}