"use client";

import { useMemo } from "react";
import { useClient } from "@/components/client/ClientProvider";
import { DataDownload } from "@/components/client/DataDownload";
import { FreshnessStrip } from "@/components/client/FreshnessStrip";
import { Card, CardHead, Chip, Empty, ProgressRow, RestrictedBlock, Table, Td } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { KpiFigure } from "@/components/common/KpiFigure";
import { num, pct } from "@/lib/client-model";

const TONE = { Available: "positive", Balanced: "info", "At capacity": "caution" };

function ClientStaffingPage() {
  const { model } = useClient();
  const { staffing } = model;

  const blockRows = useMemo(() => {
    const covered = new Set();
    staffing.rows.forEach((row) =>
      row.institutions
        .split(", ")
        .filter(Boolean)
        .forEach((name) => covered.add(name)),
    );
    const map = new Map();
    model.institutions
      .filter((row) => row.verified > 0)
      .forEach((row) => {
        const key = row.block || "Not recorded";
        if (!map.has(key)) map.set(key, { block: key, institutions: 0, covered: 0 });
        const target = map.get(key);
        target.institutions += 1;
        if (covered.has(row.name)) target.covered += 1;
      });
    return [...map.values()].sort((a, b) => b.institutions - a.institutions);
  }, [model.institutions, staffing.rows]);

  if (!model.permissions?.views?.counselling) {
    return (
      <RestrictedBlock
        title="Staffing monitoring is not assigned to this account"
        message="Counsellor staffing and utilisation is available only where the programme has assigned counselling permissions."
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Counselling, Career Cell & mentorship"
        title="Counsellor staffing and utilisation"
        actions={
          <DataDownload
            name="Counsellor workload summary"
            description="Aggregated counsellor workload and availability"
            columns={[
              { key: "ref", label: "Counsellor reference" },
              { key: "institutions", label: "Assigned institution" },
              { key: "students", label: "Assigned students" },
              { key: "planned", label: "Sessions planned" },
              { key: "completed", label: "Sessions completed" },
              { key: "pending", label: "Pending activities" },
              { key: "availability", label: "Availability" },
            ]}
            rows={staffing.rows}
          />
        }
      />

      <FreshnessStrip note="Staffing is derived from the counsellor assigned to each verified student, group session and counselling request." />

      <div className="avenues-grid-figures">
        {[
          { label: "Personnel deployed", value: staffing.personnel, tone: "ember" },
          { label: "Active counsellors", value: staffing.active, tone: "positive" },
          { label: "Available capacity", value: staffing.available, tone: "info" },
          { label: "Institution vacancies", value: staffing.vacancies, tone: staffing.vacancies > 0 ? "caution" : "neutral" },
          { label: "Institutions covered", value: `${staffing.institutionsCovered}/${staffing.institutionsTotal}`, tone: "violet" },
          { label: "Assigned students", value: staffing.assignedStudents, tone: "info" },
        ].map((figure) => (
          <KpiFigure
            key={figure.label}
            tone={figure.tone}
            label={figure.label}
            value={typeof figure.value === "number" ? num(figure.value) : figure.value}
            size="lg"
          />
        ))}
      </div>
      <PageRoleSummary>
        Counsellor staffing — see deployment, capacity and workload by institution so you can spot vacancies and utilisation pressure.
      </PageRoleSummary>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHead
            eyebrow="Utilisation"
            title="Delivered against pending activity"
            description="Completed counselling activity compared with the work still open in the selected period."
          />
          <div className="divide-y divide-border/60 px-4 py-1">
            <ProgressRow
              label="Group sessions completed"
              value={staffing.groupSessions}
              denominator={model.counselling.groupsFormed}
              percent={pct(staffing.groupSessions, model.counselling.groupsFormed)}
              note="Completed group sessions against groups formed."
              tone="positive"
            />
            <ProgressRow
              label="Individual sessions completed"
              value={staffing.individualSessions}
              denominator={model.counselling.requests.total}
              percent={pct(staffing.individualSessions, model.counselling.requests.total)}
              note="Completed individual sessions against requests raised — counselling follows an identified need."
              tone="info"
            />
            <ProgressRow
              label="Pending counselling requests"
              value={staffing.pendingRequests}
              denominator={model.counselling.requests.total}
              percent={pct(staffing.pendingRequests, model.counselling.requests.total)}
              note="Requests awaiting scheduling or action."
              tone="caution"
            />
            <ProgressRow
              label="Pending follow-ups"
              value={staffing.pendingFollowUps}
              denominator={model.counselling.followUps.total}
              percent={pct(staffing.pendingFollowUps, model.counselling.followUps.total)}
              note="Follow-ups not yet closed."
              tone="violet"
            />
          </div>
        </Card>

        <Card>
          <CardHead
            eyebrow="Coverage by block"
            title="Institutions with an assigned counsellor"
            description="Institutions holding verified students, and how many of those have a counsellor assigned."
            action={<Chip tone="neutral">Substitutions not recorded in source data</Chip>}
          />
          {blockRows.length === 0 ? (
            <div className="p-4">
              <Empty title="No block coverage recorded" description="No verified students are in scope for the selected filters." />
            </div>
          ) : (
            <Table
              head={[
                { key: "block", label: "Block" },
                { key: "institutions", label: "Institutions", align: "right" },
                { key: "covered", label: "Covered", align: "right" },
                { key: "share", label: "Coverage", align: "right" },
              ]}
              minWidth={420}
            >
              {blockRows.map((row) => (
                <tr key={row.block}>
                  <Td className="font-medium">{row.block}</Td>
                  <Td align="right">{num(row.institutions)}</Td>
                  <Td align="right">{num(row.covered)}</Td>
                  <Td align="right">{pct(row.covered, row.institutions)}%</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>

      <Card>
        <CardHead
          eyebrow="Workload summary"
          title="Counsellor workload and availability"
          description="Aggregated per counsellor reference. No student identity or counselling record is exposed. Availability is derived from assigned caseload and open activity."
        />
        {staffing.rows.length === 0 ? (
          <div className="p-4">
            <Empty title="No counsellor records" description="No counsellor assignment is recorded for the selected scope." />
          </div>
        ) : (
          <Table
            head={[
              { key: "ref", label: "Counsellor reference" },
              { key: "institutions", label: "Assigned institution" },
              { key: "students", label: "Assigned students", align: "right" },
              { key: "planned", label: "Sessions planned", align: "right" },
              { key: "completed", label: "Completed", align: "right" },
              { key: "pending", label: "Pending", align: "right" },
              { key: "availability", label: "Availability" },
            ]}
            minWidth={820}
          >
            {staffing.rows.map((row) => (
              <tr key={row.ref}>
                <Td className="font-medium">{row.ref}</Td>
                <Td className="max-w-[260px] truncate">{row.institutions}</Td>
                <Td align="right">{num(row.students)}</Td>
                <Td align="right">{num(row.planned)}</Td>
                <Td align="right">{num(row.completed)}</Td>
                <Td align="right">{num(row.pending)}</Td>
                <Td>
                  <Chip tone={TONE[row.availability] || "neutral"}>{row.availability}</Chip>
                </Td>
              </tr>
            ))}
          </Table>
        )}
        <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-relaxed text-muted-foreground">
          Staff substitutions are not recorded in the source data, so none are reported. Counsellor accounts remain under administrator control.
        </p>
      </Card>
    </div>
  );
}

export default ClientStaffingPage;
