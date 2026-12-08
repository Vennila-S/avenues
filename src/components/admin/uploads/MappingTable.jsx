import { TEMPLATE_FIELDS } from "@/lib/admin-model";
import { Chip } from "@/components/client/ui";

const selectCls =
  "h-7 w-full rounded-md border border-input bg-background px-1.5 text-[11px] focus:outline-none focus:ring-2 focus:ring-ring/30";

export function MappingTable({ headers, mapping, onChange }) {
  const mappedFields = Object.values(mapping).filter(Boolean);
  const missing = TEMPLATE_FIELDS.filter((field) => field.required && !mappedFields.includes(field.key));
  const unmatched = headers.filter((header) => !mapping[header]);
  const usedFields = new Set(mappedFields);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone="positive">{mappedFields.length} matched columns</Chip>
        <Chip tone={unmatched.length ? "caution" : "neutral"}>{unmatched.length} unmatched columns</Chip>
        <Chip tone={missing.length ? "critical" : "positive"}>
          {missing.length ? `${missing.length} missing mandatory field(s)` : "All mandatory fields mapped"}
        </Chip>
      </div>

      {missing.length > 0 && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-800">
          Map every mandatory field before continuing. Missing: {missing.map((field) => field.label).join(", ")}.
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full border-collapse text-left" style={{ minWidth: 520 }}>
          <thead>
            <tr>
              {["Uploaded column", "Maps to platform field", "Status"].map((label) => (
                <th
                  key={label}
                  className="border-b border-border px-3 py-2 text-[9.5px] font-semibold uppercase tracking-[0.13em] text-muted-foreground"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {headers.map((header) => (
              <tr key={header}>
                <td className="border-b border-border/60 px-3 py-1.5 text-[11.5px] font-medium">{header}</td>
                <td className="border-b border-border/60 px-3 py-1.5">
                  <select
                    value={mapping[header] || ""}
                    onChange={(event) => onChange(header, event.target.value)}
                    className={selectCls}
                    aria-label={`Map column ${header}`}
                  >
                    <option value="">Do not import this column</option>
                    {TEMPLATE_FIELDS.map((field) => (
                      <option key={field.key} value={field.key} disabled={usedFields.has(field.key) && mapping[header] !== field.key}>
                        {field.label}
                        {field.required ? " *" : ""}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="border-b border-border/60 px-3 py-1.5">
                  {mapping[header] ? (
                    <Chip tone="positive">Matched</Chip>
                  ) : (
                    <Chip tone="neutral">Not imported</Chip>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[10px] leading-snug text-muted-foreground">
        * Required. Imports cannot create institutions, blocks or districts: an unmatched institution is rejected during
        validation.
      </p>
    </div>
  );
}