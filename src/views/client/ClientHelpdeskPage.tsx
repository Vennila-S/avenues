"use client";

import { useMemo, useState } from "react";
import { useClient } from "@/components/client/ClientProvider";
import { BreakdownCard } from "@/components/client/BreakdownCard";
import { DataDownload } from "@/components/client/DataDownload";
import { FreshnessStrip } from "@/components/client/FreshnessStrip";
import { Card, CardHead, Chip, Empty, PageTitle, ProgressRow, RestrictedBlock, Table, Td } from "@/components/client/ui";
import { num, pct } from "@/lib/client-model";
import { cn } from "@/lib/utils";

const STATUSES = ["all", "received", "acknowledged", "in_progress", "resolved", "escalated", "overdue"];

function ClientHelpdeskPage() {
  const { model } = useClient();
  const { helpdesk } = model;
  const [status, setStatus] = useState("all");

  const rows = useMemo(
    () => (status === "all" ? helpdesk.rows : helpdesk.rows.filter((row) => row.status === status)),
    [helpdesk.rows, status],
  );

  const institutionRows = useMemo(() => {
    const map = new Map();
    helpdesk.rows.forEach((row) => {
      if (!map.has(row.institution)) map.set(row.institution, { institution: row.institution, received: 0, resolved: 0, pending: 0 });
      const target = map.get(row.institution);
      target.received += 1;
      if (row.status === "resolved") target.resolved += 1;
      else target.pending += 1;
    });
    return [...map.values()].sort((a, b) => b.received - a.received);
  }, [helpdesk.rows]);

  if (!model.permissions?.views?.counselling) {
    return (
      <RestrictedBlock
        title="Counselling and helpdesk monitoring is not assigned to this account"
        message="Helpdesk and referral monitoring is available only where the programme has assigned counselling permissions."
      />
    );
  }

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Counselling, Career Cell & mentorship"
        title="Career Cell and helpdesk monitoring"
        description="Ticket counts and permitted operational status only. Case descriptions, complaints and counselling notes are never exposed to the client role."
        actions={
          <DataDownload
            name="Career Cell helpdesk summary"
            description="Aggregated helpdesk position by institution"
            columns={[
              { key: "institution", label: "Institution" },
              { key: "received", label: "Received" },
              { key: "resolved", label: "Resolved" },
              { key: "pending", label: "Pending" },
            ]}
            rows={institutionRows}
          />
        }
      />

      <FreshnessStrip note="Helpdesk records are counted by the date the ticket was received, inside the selected reporting period." />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Tickets received", value: helpdesk.received },
          { label: "Acknowledged", value: helpdesk.acknowledged },
          { label: "Resolved", value: helpdesk.resolved },
          { label: "Pending", value: helpdesk.pending },
          { label: "Overdue", value: helpdesk.overdue },
          { label: "Resolution rate", value: `${helpdesk.resolutionRate}%` },
        ].map((figure) => (
          <div key={figure.label} className="rounded-xl border border-border bg-card px-3.5 py-3">
            <p className="text-[9px] font-semibold uppercase leading-tight tracking-[0.13em] text-muted-foreground">{figure.label}</p>
            <p className="mt-1.5 font-heading text-[22px] font-semibold leading-none tabular-nums">
              {typeof figure.value === "number" ? num(figure.value) : figure.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHead
            eyebrow="Referral tracking"
            title="Referrals received and completed"
            description="Referrals are tickets that were passed to counselling or to the district career cell."
          />
          <div className="divide-y divide-border/60 px-4 py-1">
            <ProgressRow
              label="Referrals received"
              value={helpdesk.referralsReceived}
              denominator={helpdesk.received}
              percent={pct(helpdesk.referralsReceived, helpdesk.received)}
              note="Share of all helpdesk tickets that carried a referral."
              tone="info"
            />
            <ProgressRow
              label="Referrals completed"
              value={helpdesk.referralsCompleted}
              denominator={helpdesk.referralsReceived}
              percent={pct(helpdesk.referralsCompleted, helpdesk.referralsReceived)}
              note="Referral denominator, not the student population."
              tone="positive"
            />
            <ProgressRow
              label="Referrals pending"
              value={helpdesk.referralsPending}
              denominator={helpdesk.referralsReceived}
              percent={pct(helpdesk.referralsPending, helpdesk.referralsReceived)}
              note="Referrals still open at the end of the reporting period."
              tone="caution"
            />
          </div>
        </Card>

        <BreakdownCard
          eyebrow="Ticket analysis"
          title="Tickets by source, status and priority"
          description="Aggregate position for the selected period and scope."
          dimensions={[
            { key: "source", label: "Source", data: helpdesk.bySource },
            { key: "status", label: "Status", data: helpdesk.byStatus },
            { key: "priority", label: "Priority", data: helpdesk.byPriority },
            { key: "institution", label: "Institution", data: helpdesk.byInstitution },
          ]}
          footnote="Counts only — no case descriptions are held in the client dataset."
        />
      </div>

      <Card>
        <CardHead
          eyebrow="Operational status"
          title="Permitted ticket register"
          description="Reference, category, status and referral route only. Subject lines and resolution notes remain restricted."
          action={
            <div className="flex flex-wrap items-center gap-1">
              {STATUSES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setStatus(item)}
                  className={cn(
                    "rounded px-2 py-0.5 text-[10.5px] font-medium capitalize transition-colors",
                    status === item ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          }
        />
        {rows.length === 0 ? (
          <div className="p-4">
            <Empty title="No tickets in this view" description="No helpdesk ticket matches the selected status and filters." />
          </div>
        ) : (
          <Table
            head={[
              { key: "source", label: "Source" },
              { key: "institution", label: "Institution" },
              { key: "received", label: "Received" },
              { key: "priority", label: "Priority" },
              { key: "status", label: "Status" },
              { key: "referral", label: "Referral route" },
              { key: "assigned", label: "Assigned" },
            ]}
            minWidth={720}
          >
            {rows.slice(0, 40).map((row, index) => (
              <tr key={`${row.institution}-${row.received_date}-${index}`}>
                <Td>{row.sourceLabel}</Td>
                <Td className="font-medium">{row.institution}</Td>
                <Td>{row.received_date || "—"}</Td>
                <Td className="capitalize">{row.priority}</Td>
                <Td>
                  <Chip tone={row.status === "resolved" ? "positive" : row.status === "overdue" ? "critical" : row.status === "escalated" ? "violet" : "caution"}>
                    {row.statusLabel}
                  </Chip>
                </Td>
                <Td>{row.referralLabel}</Td>
                <Td>{row.assigned ? "Assigned" : "Unassigned"}</Td>
              </tr>
            ))}
          </Table>
        )}
        <p className="border-t border-border/70 px-4 py-2 text-[10px] text-muted-foreground">
          Showing up to 40 records. Counts above are complete for the selected scope.
        </p>
      </Card>
    </div>
  );
}

export default ClientHelpdeskPage;
