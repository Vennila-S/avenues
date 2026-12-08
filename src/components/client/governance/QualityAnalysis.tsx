import { useClient } from "@/components/client/ClientProvider";
import { Card, CardHead, Chip, ProgressRow, Table, Td } from "@/components/client/ui";
import { num, pct } from "@/lib/client-model";

export function QualityAudit() {
  const { model } = useClient();
  const { pathwayAudit, complaints } = model.governance;
  const pathway = model.impact.pathway;

  const auditFigures = [
    { label: "Plans in scope", value: pathwayAudit.total },
    { label: "Reviewed", value: pathwayAudit.reviewed },
    { label: "Awaiting review", value: pathwayAudit.awaiting },
    { label: "Requiring correction", value: pathwayAudit.corrections },
  ];

  const complaintFigures = [
    { label: "Received", value: complaints.received },
    { label: "Acknowledged", value: complaints.acknowledged },
    { label: "Resolved", value: complaints.resolved },
    { label: "Open", value: complaints.open },
    { label: "Corrective assigned", value: complaints.correctiveAssigned },
    { label: "Corrective completed", value: complaints.correctiveCompleted },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHead
          eyebrow="Pathway plan quality"
          title="Plans generated, shared and acknowledged"
          description="Classes XI–XII and College only. Classes IX–X are monitored through stream and subject exploration."
          action={<Chip tone="info">{num(pathwayAudit.streamExplorations)} stream explorations</Chip>}
        />
        <div className="divide-y divide-border/60 px-4 py-1">
          <ProgressRow
            label="Eligible students"
            value={pathway.eligible}
            denominator={pathway.eligible}
            percent={100}
            note="Verified Classes XI–XII and College students."
            tone="neutral"
          />
          <ProgressRow
            label="Plans generated"
            value={pathway.generated}
            denominator={pathway.eligible}
            percent={pct(pathway.generated, pathway.eligible)}
            note="Pathway plans on record."
            tone="info"
          />
          <ProgressRow
            label="Plans shared with students"
            value={pathway.shared}
            denominator={pathway.generated}
            percent={pct(pathway.shared, pathway.generated)}
            note="Shared against plans generated, not against every student."
            tone="violet"
          />
          <ProgressRow
            label="Student acknowledgements"
            value={pathway.acknowledged}
            denominator={pathway.generated}
            percent={pct(pathway.acknowledged, pathway.generated)}
            note="Acknowledgement recorded by the student."
            tone="positive"
          />
          <ProgressRow
            label="Actions completed"
            value={pathway.actionsCompleted}
            denominator={pathway.generated}
            percent={pct(pathway.actionsCompleted, pathway.generated)}
            note="Next steps recorded as complete."
            tone="positive"
          />
        </div>
        <Table
          head={[
            { key: "cohort", label: "Cohort" },
            { key: "eligible", label: "Eligible", align: "right" },
            { key: "generated", label: "Generated", align: "right" },
            { key: "shared", label: "Shared", align: "right" },
            { key: "acknowledged", label: "Acknowledged", align: "right" },
            { key: "reviewed", label: "Reviewed", align: "right" },
            { key: "corrections", label: "Corrections", align: "right" },
          ]}
          minWidth={720}
        >
          {pathwayAudit.byCohort.map((row) => (
            <tr key={row.cohort}>
              <Td className="font-medium">{row.cohort}</Td>
              <Td align="right">{num(row.eligible)}</Td>
              <Td align="right">{num(row.generated)}</Td>
              <Td align="right">{num(row.shared)}</Td>
              <Td align="right">{num(row.acknowledged)}</Td>
              <Td align="right">{num(row.reviewed)}</Td>
              <Td align="right">{num(row.corrections)}</Td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card>
        <CardHead
          eyebrow="Pathway plan audit"
          title="Review criteria met by recorded plans"
          description="Each criterion is derived from the content of the recorded plan, so the audit reflects the plans themselves."
          action={<Chip tone={pathwayAudit.reviewed > 0 ? "positive" : "caution"}>{num(pathwayAudit.reviewed)} reviewed</Chip>}
        />
        <div className="grid grid-cols-2 gap-2.5 px-4 py-3 sm:grid-cols-4">
          {auditFigures.map((figure) => (
            <div key={figure.label}>
              <p className="text-[9px] font-semibold uppercase leading-tight tracking-[0.13em] text-muted-foreground">{figure.label}</p>
              <p className="mt-1 font-heading text-[18px] font-semibold leading-none tabular-nums">{num(figure.value)}</p>
            </div>
          ))}
        </div>
        <Table
          head={[
            { key: "criterion", label: "Review criterion" },
            { key: "met", label: "Plans meeting it", align: "right" },
            { key: "percent", label: "Share", align: "right" },
          ]}
          minWidth={520}
        >
          {pathwayAudit.criteria.map((row) => (
            <tr key={row.key}>
              <Td className="font-medium">{row.label}</Td>
              <Td align="right">{num(row.met)}</Td>
              <Td align="right">{row.percent}%</Td>
            </tr>
          ))}
        </Table>
        <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-relaxed text-muted-foreground">
          Shares use plans in scope as the denominator. The client can read this audit but cannot amend a plan or its review status.
        </p>
      </Card>

      <Card>
        <CardHead
          eyebrow="Complaints & corrective actions"
          title="Raised-priority cases and their resolution"
          description="Derived from raised-priority helpdesk cases. Complaint descriptions and safeguarding records remain restricted."
        />
        <div className="grid grid-cols-2 gap-2.5 px-4 py-3 sm:grid-cols-3">
          {complaintFigures.map((figure) => (
            <div key={figure.label}>
              <p className="text-[9px] font-semibold uppercase leading-tight tracking-[0.13em] text-muted-foreground">{figure.label}</p>
              <p className="mt-1 font-heading text-[18px] font-semibold leading-none tabular-nums">{num(figure.value)}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-border/70 px-4 py-1">
          <ProgressRow
            label="Complaints resolved"
            value={complaints.resolved}
            denominator={complaints.received}
            percent={pct(complaints.resolved, complaints.received)}
            note="Resolution measured against complaints received."
            tone="positive"
          />
        </div>
      </Card>
    </div>
  );
}