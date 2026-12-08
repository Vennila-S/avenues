import { useClient } from "@/components/client/ClientProvider";
import { Card, CardHead, Chip, Empty, Table, Td } from "@/components/client/ui";
import { num, prettyDateTime } from "@/lib/client-model";

const SYNC_TONE = { healthy: "positive", delayed: "caution", failed: "critical" };
const SECURITY_TONE = { verified: "positive", under_review: "caution", action_required: "critical" };
const REVIEW_TONE = { completed: "positive", scheduled: "info", overdue: "critical" };

const label = (value) => String(value || "").replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export function PlatformHealth() {
  const { model } = useClient();
  const { platform, deliverables } = model.governance;
  const health = platform.health;
  const { dataQuality } = model;

  return (
    <div className="space-y-4">
      <Card>
        <CardHead
          eyebrow="Platform health & service delivery"
          title="Availability, incidents and data synchronisation"
          description="High-level service indicators only. Technical vulnerabilities, credentials and internal security detail are never exposed."
          action={health ? <Chip tone="neutral">{health.period || "Current period"}</Chip> : null}
        />
        {!health ? (
          <div className="p-4">
            <Empty title="No platform health record" description="No service record has been recorded for this reporting period." />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 px-4 py-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Uptime", value: `${health.uptime}%` },
              { label: "Open incidents", value: num(platform.openIncidents) },
              { label: "Resolved incidents", value: num(platform.resolvedIncidents) },
              { label: "Support tickets", value: num(health.supportTickets) },
              { label: "Exports succeeded", value: num(health.exportsSuccessful) },
              { label: "Exports failed", value: num(health.exportsFailed) },
            ].map((figure) => (
              <div key={figure.label}>
                <p className="text-[9px] font-semibold uppercase leading-tight tracking-[0.13em] text-muted-foreground">{figure.label}</p>
                <p className="mt-1 font-heading text-[18px] font-semibold leading-none tabular-nums">{figure.value}</p>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border/70 px-4 py-2.5">
          {health && <Chip tone={SYNC_TONE[health.sync] || "neutral"}>Synchronisation · {label(health.sync)}</Chip>}
          {health && <Chip tone={SECURITY_TONE[health.security] || "neutral"}>Access & account security · {label(health.security)}</Chip>}
          {health && <Chip tone={REVIEW_TONE[health.dataProtection] || "neutral"}>Data protection review · {label(health.dataProtection)}</Chip>}
          {health && <span className="text-[10px] text-muted-foreground">Last synchronisation {prettyDateTime(health.lastSync)}</span>}
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHead
            eyebrow="Incident summary"
            title="Recorded service incidents"
            description="Reference, category, date reported and status. Resolution dates appear only where the incident is resolved."
          />
          {platform.incidents.length === 0 ? (
            <div className="p-4">
              <Empty title="No incidents recorded" description="No service incident has been recorded in this reporting period." />
            </div>
          ) : (
            <Table
              head={[
                { key: "ref", label: "Reference" },
                { key: "category", label: "Category" },
                { key: "reported", label: "Reported" },
                { key: "status", label: "Status" },
                { key: "resolved", label: "Resolved" },
              ]}
              minWidth={600}
            >
              {platform.incidents.map((row) => (
                <tr key={row.ref}>
                  <Td className="font-medium">{row.ref}</Td>
                  <Td>{label(row.category)}</Td>
                  <Td>{row.reported_on || "—"}</Td>
                  <Td>
                    <Chip tone={row.status === "resolved" ? "positive" : row.status === "monitoring" ? "caution" : "critical"}>
                      {label(row.status)}
                    </Chip>
                  </Td>
                  <Td>{row.resolved_on || "—"}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>

        <Card>
          <CardHead
            eyebrow="Data export monitoring"
            title="Reports generated and downloaded"
            description="This representative's own export activity, recorded in the audit trail."
          />
          <div className="grid grid-cols-2 gap-2.5 px-4 py-3">
            {[
              { label: "Reports generated", value: platform.exports.generated },
              { label: "Downloads recorded", value: platform.exports.downloaded },
              { label: "Prepared, not downloaded", value: platform.exports.prepared },
              { label: "Failed exports", value: health ? health.exportsFailed : 0 },
            ].map((figure) => (
              <div key={figure.label}>
                <p className="text-[9px] font-semibold uppercase leading-tight tracking-[0.13em] text-muted-foreground">{figure.label}</p>
                <p className="mt-1 font-heading text-[18px] font-semibold leading-none tabular-nums">{num(figure.value)}</p>
              </div>
            ))}
          </div>
          <p className="border-t border-border/70 px-4 py-2 text-[10px] text-muted-foreground">
            Last export activity {prettyDateTime(platform.exports.lastActivity)}
          </p>
        </Card>
      </div>

      <Card>
        <CardHead
          eyebrow="Data quality"
          title="Record quality indicators"
          description="Aggregate quality information only. The client has no permission to modify individual student records."
        />
        <div className="grid grid-cols-2 gap-2.5 px-4 py-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: "Awaiting verification", value: dataQuality.awaitingVerification },
            { label: "Returned for correction", value: dataQuality.returned },
            { label: "Duplicate records flagged", value: dataQuality.duplicates },
            { label: "Incomplete records", value: dataQuality.incomplete },
            { label: "Discrepancies", value: dataQuality.discrepancies },
          ].map((figure) => (
            <div key={figure.label}>
              <p className="text-[9px] font-semibold uppercase leading-tight tracking-[0.13em] text-muted-foreground">{figure.label}</p>
              <p className="mt-1 font-heading text-[18px] font-semibold leading-none tabular-nums">{num(figure.value)}</p>
            </div>
          ))}
        </div>
        <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-relaxed text-muted-foreground">
          Duplicates are matched on email address and on name within the same institution. Discrepancies count completed assessments whose
          student is not in the verified Programme Base. {num(deliverables.delayed)} deliverables are currently recorded as delayed.
        </p>
      </Card>
    </div>
  );
}