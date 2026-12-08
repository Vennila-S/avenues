import { useClient } from "@/components/client/ClientProvider";
import { Card, CardHead, Chip, Empty, ProgressRow, Table, Td } from "@/components/client/ui";
import { num, pct } from "@/lib/client-model";

const label = (value) => String(value || "").replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export function MilestoneCard() {
  const { model } = useClient();
  const { milestones } = model.governance;

  const figures = [
    { label: "Not started", value: milestones.notStarted },
    { label: "In progress", value: milestones.inProgress },
    { label: "Submitted", value: milestones.submitted },
    { label: "Under review", value: milestones.underReview },
    { label: "Accepted", value: milestones.accepted },
    { label: "Delayed", value: milestones.delayed },
  ];

  return (
    <Card>
      <CardHead
        eyebrow="Milestone status"
        title="Accepted milestones are reported separately from submitted ones"
        description="A milestone is only counted as accepted when the acceptance status records it as accepted."
        action={<Chip tone="neutral">{milestones.total} milestones</Chip>}
      />
      <div className="grid grid-cols-3 gap-2.5 px-4 py-3 sm:grid-cols-6">
        {figures.map((figure) => (
          <div key={figure.label}>
            <p className="text-[9px] font-semibold uppercase leading-tight tracking-[0.13em] text-muted-foreground">{figure.label}</p>
            <p className="mt-1 font-heading text-[19px] font-semibold leading-none tabular-nums">{num(figure.value)}</p>
          </div>
        ))}
      </div>

      {milestones.rows.length === 0 ? (
        <div className="p-4">
          <Empty title="No milestones recorded" description="Milestone dates must come from the approved contract schedule." />
        </div>
      ) : (
        <Table
          head={[
            { key: "milestone", label: "Milestone" },
            { key: "deliverable", label: "Deliverable" },
            { key: "month", label: "Month", align: "right" },
            { key: "planned", label: "Planned date" },
            { key: "actual", label: "Actual date" },
            { key: "status", label: "Status" },
          ]}
          minWidth={760}
        >
          {milestones.rows.map((row) => (
            <tr key={row.ref}>
              <Td className="font-medium">{row.title}</Td>
              <Td>{row.deliverable || "—"}</Td>
              <Td align="right">{row.month ? num(row.month) : "—"}</Td>
              <Td>{row.planned_date || "—"}</Td>
              <Td>{row.actual_date || "—"}</Td>
              <Td>
                <Chip
                  tone={
                    row.status === "accepted" || row.status === "completed"
                      ? "positive"
                      : row.status === "delayed"
                        ? "critical"
                        : row.status === "submitted"
                          ? "info"
                          : row.status === "under_review"
                            ? "violet"
                            : "neutral"
                  }
                >
                  {label(row.status)}
                </Chip>
              </Td>
            </tr>
          ))}
        </Table>
      )}
      <div className="border-t border-border/70 px-4 py-1">
        <ProgressRow
          label="Milestones accepted"
          value={milestones.accepted}
          denominator={milestones.total}
          percent={pct(milestones.accepted, milestones.total)}
          note="Submitted and under-review milestones are excluded from this measure."
          tone="positive"
        />
      </div>
    </Card>
  );
}