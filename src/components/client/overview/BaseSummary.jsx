import { Info, ShieldCheck } from "lucide-react";
import { useClient } from "@/components/client/ClientProvider";
import { Bar, Card, CardHead, Chip, Note, Table, Td } from "@/components/client/ui";
import { num, pct } from "@/lib/client-model";

export function BaseSummary() {
  const { model } = useClient();
  const { registration } = model;

  return (
    <Card>
      <CardHead
        eyebrow="Registration & verification"
        title="Registration Base vs Programme Base"
        description="Two independent values. The Programme Base never includes unverified registrations."
        action={
          <span
            title="The Registration Base counts every successfully submitted registration. The Programme Base counts only students whose details and eligibility an authorised M&E user has verified."
            className="inline-flex cursor-help items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground"
          >
            <Info className="h-3 w-3" aria-hidden="true" />
            Definitions
          </span>
        }
      />

      <div className="grid gap-3 px-4 py-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-secondary/30 px-3.5 py-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Registration Base</p>
          <p className="mt-1.5 font-heading text-[30px] font-semibold leading-none tabular-nums">{num(registration.base)}</p>
          <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">
            All successfully submitted student registrations, irrespective of verification status.
          </p>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3.5 py-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-emerald-800">Programme Base</p>
          <p className="mt-1.5 font-heading text-[30px] font-semibold leading-none tabular-nums text-emerald-900">
            {num(registration.verified)}
          </p>
          <p className="mt-1.5 text-[10.5px] leading-snug text-emerald-800/80">
            Students verified by M&amp;E — the eligible base used for every downstream indicator.
          </p>
        </div>
      </div>

      <div className="px-4 pb-4">
        <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
          <span>Verified share of the Registration Base</span>
          <span className="font-semibold text-foreground">
            {registration.verified} of {registration.base} · {registration.verificationRate}%
          </span>
        </div>
        <Bar value={registration.verificationRate} tone="positive" className="mt-1.5 h-2" />
      </div>

      <div className="border-t border-border/70">
        <Table head={["Registration status", "Records", "Share", "In Programme Base"]} minWidth={480}>
          {registration.byStatus.map((status) => (
            <tr key={status.key}>
              <Td>
                <span className="flex items-center gap-1.5">
                  <Chip tone={status.tone}>{status.label}</Chip>
                </span>
              </Td>
              <Td align="right">{status.display}</Td>
              <Td align="right">{status.percent}%</Td>
              <Td align="right">
                {status.key === "verified" ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    Yes
                  </span>
                ) : (
                  <span className="text-muted-foreground">No</span>
                )}
              </Td>
            </tr>
          ))}
        </Table>
      </div>

      <div className="border-t border-border/70 px-4 py-3">
        <Note tone="caution" title="Incomplete data notice">
          {registration.pending > 0
            ? `${registration.pending} registration${registration.pending === 1 ? "" : "s"} are awaiting verification or correction. The Programme Base reflects verified eligible students only, so downstream percentages use the verified base as their denominator.`
            : "All registrations in the selected scope are verified. The Programme Base matches the Registration Base for this period."}
        </Note>
        <p className="mt-2 text-[10px] text-muted-foreground">
          Pending records: {num(registration.pending)} · Returned for correction: {num(registration.returned)} · Recorded
          exceptions: {num(registration.exceptions)} · Pending share:{" "}
          {pct(registration.pending, registration.base)}%
        </p>
      </div>
    </Card>
  );
}