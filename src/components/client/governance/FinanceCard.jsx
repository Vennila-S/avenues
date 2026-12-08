import { useClient } from "@/components/client/ClientProvider";
import { Card, CardHead, Chip, ProgressRow, Table, Td } from "@/components/client/ui";
import { num, pct, prettyDay } from "@/lib/client-model";

const money = (value, currency) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency || "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

// Financial and contractual monitoring is hidden entirely unless the client
// account holds the explicit financial reporting permission. Values are read
// from authorised records only; nothing here is editable by the client.
export function FinanceCard() {
  const { model } = useClient();
  if (!model.permissions?.finance) return null;

  const finance = model.governance.finance;

  return (
    <Card>
      <CardHead
        eyebrow="Finance & contract"
        title="Approved contract and expenditure position"
        description="Sourced from authorised contractual and finance records. Read-only: the client cannot edit figures, approve expenditure or authorise payments."
        action={<Chip tone="violet">Financial reporting permission</Chip>}
      />
      {!finance ? (
        <p className="px-4 py-6 text-center text-[11.5px] text-muted-foreground">
          No financial summary has been recorded for this programme period.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 px-4 py-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Approved contract value", value: money(finance.contractValue, finance.currency) },
              { label: "Accepted milestones", value: num(finance.acceptedMilestones) },
              { label: "Approved expenditure", value: money(finance.approvedExpenditure, finance.currency) },
              { label: "Remaining budget", value: money(finance.remaining, finance.currency) },
              { label: "Forecast expenditure", value: money(finance.forecast, finance.currency) },
              { label: "Reporting date", value: prettyDay(finance.reportingDate) },
            ].map((figure) => (
              <div key={figure.label}>
                <p className="text-[9px] font-semibold uppercase leading-tight tracking-[0.13em] text-muted-foreground">{figure.label}</p>
                <p className="mt-1 font-heading text-[15px] font-semibold leading-tight tabular-nums">{figure.value}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-border/70 px-4 py-1">
            <ProgressRow
              label="Expenditure against approved contract"
              value={finance.approvedExpenditure}
              denominator={finance.contractValue}
              percent={finance.spent}
              note={`Reporting period ${finance.period || "not recorded"}. Forecast variance against approved expenditure ${money(
                finance.forecastVariance,
                finance.currency,
              )}.`}
              tone="violet"
            />
          </div>
          {finance.history.length > 1 && (
            <Table
              head={[
                { key: "period", label: "Reporting period" },
                { key: "date", label: "Reporting date" },
                { key: "expenditure", label: "Approved expenditure", align: "right" },
                { key: "forecast", label: "Forecast", align: "right" },
                { key: "share", label: "Of contract", align: "right" },
              ]}
              minWidth={620}
            >
              {finance.history.map((row) => (
                <tr key={`${row.period}-${row.reportingDate}`}>
                  <Td className="font-medium">{row.period || "—"}</Td>
                  <Td>{prettyDay(row.reportingDate)}</Td>
                  <Td align="right">{money(row.approvedExpenditure, row.currency)}</Td>
                  <Td align="right">{money(row.forecast, row.currency)}</Td>
                  <Td align="right">{pct(row.approvedExpenditure, row.contractValue)}%</Td>
                </tr>
              ))}
            </Table>
          )}
          {finance.notes && (
            <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-relaxed text-muted-foreground">{finance.notes}</p>
          )}
        </>
      )}
    </Card>
  );
}