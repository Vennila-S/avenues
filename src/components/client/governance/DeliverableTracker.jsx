import { useState } from "react";
import { useClient } from "@/components/client/ClientProvider";
import { Card, CardHead, Chip, Empty, ProgressRow, Table, Td, btn } from "@/components/client/ui";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { num, pct, prettyDay } from "@/lib/client-model";

const STATUS_TONE = {
  accepted: "positive",
  completed: "positive",
  submitted: "info",
  under_review: "violet",
  in_progress: "caution",
  not_started: "neutral",
  delayed: "critical",
};

const ACCEPTANCE_TONE = { accepted: "positive", pending: "caution", changes_requested: "critical", not_applicable: "neutral" };

const label = (value) => String(value || "").replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export function DeliverableTracker() {
  const { model } = useClient();
  const { deliverables, milestones } = model.governance;
  const [selected, setSelected] = useState(null);

  const linkedMilestones = selected
    ? milestones.rows.filter((row) => row.deliverable && row.deliverable === selected.id)
    : [];

  return (
    <Card>
      <CardHead
        eyebrow="Deliverables D1–D7"
        title="Contractual deliverable tracker"
        description="Planned and actual dates, responsible role, completion, acceptance and supporting evidence. Submission is never presented as acceptance."
        action={<Chip tone="neutral">{deliverables.accepted} accepted of {deliverables.total}</Chip>}
      />

      {deliverables.rows.length === 0 ? (
        <div className="p-4">
          <Empty
            title="No deliverables recorded"
            description="Deliverable definitions and milestone dates must be entered from the approved contract; nothing is inferred."
          />
        </div>
      ) : (
        <Table
          head={[
            { key: "id", label: "ID" },
            { key: "title", label: "Deliverable" },
            { key: "planned", label: "Planned" },
            { key: "actual", label: "Actual" },
            { key: "status", label: "Status" },
            { key: "completion", label: "Completion", align: "right" },
            { key: "acceptance", label: "Acceptance" },
            { key: "open", label: "" },
          ]}
          minWidth={880}
        >
          {deliverables.rows.map((row) => (
            <tr key={row.id}>
              <Td className="font-semibold">{row.id}</Td>
              <Td className="font-medium">{row.title}</Td>
              <Td>{prettyDay(row.planned_date)}</Td>
              <Td>{row.actual_date ? prettyDay(row.actual_date) : "—"}</Td>
              <Td>
                <Chip tone={STATUS_TONE[row.status] || "neutral"}>{label(row.status)}</Chip>
              </Td>
              <Td align="right">{num(row.completion)}%</Td>
              <Td>
                <Chip tone={ACCEPTANCE_TONE[row.acceptance] || "neutral"}>{label(row.acceptance)}</Chip>
              </Td>
              <Td>
                <button type="button" onClick={() => setSelected(row)} className={btn.ghost}>
                  View
                </button>
              </Td>
            </tr>
          ))}
        </Table>
      )}

      <div className="border-t border-border/70 px-4 py-1">
        <ProgressRow
          label="Deliverables accepted"
          value={deliverables.accepted}
          denominator={deliverables.total}
          percent={pct(deliverables.accepted, deliverables.total)}
          note={`${deliverables.submitted} submitted or under review · ${deliverables.delayed} delayed · ${deliverables.inProgress} in progress`}
          tone="positive"
        />
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-2xl">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {selected.id} · {selected.title}
                </DialogTitle>
                <DialogDescription>{selected.description || "No description recorded for this deliverable."}</DialogDescription>
              </DialogHeader>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {[
                  ["Status", label(selected.status)],
                  ["Acceptance", label(selected.acceptance)],
                  ["Planned date", prettyDay(selected.planned_date)],
                  ["Actual completion", selected.actual_date ? prettyDay(selected.actual_date) : "Not recorded"],
                  ["Responsible", selected.responsible || "Not recorded"],
                  ["Completion", `${num(selected.completion)}%`],
                  ["Supporting evidence", selected.evidence || "No evidence attached"],
                  ["Last updated", selected.last_updated ? prettyDay(selected.last_updated) : "Not recorded"],
                ].map(([key, value]) => (
                  <div key={key} className="rounded-lg border border-border bg-secondary/40 px-3 py-2">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{key}</p>
                    <p className="mt-0.5 text-[11.5px] leading-snug">{value}</p>
                  </div>
                ))}
              </div>
              {linkedMilestones.length > 0 && (
                <div className="mt-1">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Linked milestones</p>
                  <ul className="mt-1.5 space-y-1">
                    {linkedMilestones.map((milestone) => (
                      <li key={milestone.ref} className="flex items-center justify-between gap-3 text-[11.5px]">
                        <span className="min-w-0 truncate">{milestone.title}</span>
                        <span className="shrink-0 text-muted-foreground">
                          {prettyDay(milestone.planned_date)} · {label(milestone.status)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                Read-only view. Deliverable status and acceptance are maintained by the programme team; the client cannot modify them.
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}