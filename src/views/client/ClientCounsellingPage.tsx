"use client";

import { useClient } from "@/components/client/ClientProvider";
import { BreakdownCard } from "@/components/client/BreakdownCard";
import { ExportButtons } from "@/components/client/ExportButtons";
import { TrendChart } from "@/components/client/charts";
import { Card, CardHead, Chip, Empty, Note, ProgressRow, Table, Td } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { KpiFigure } from "@/components/common/KpiFigure";
import { num, prettyDay } from "@/lib/client-model";

const STATUS_TONE = {
  completed: "positive",
  scheduled: "info",
  planned: "caution",
  draft: "neutral",
  cancelled: "critical",
};

function ClientCounsellingPage() {
  const { model } = useClient();
  const { counselling } = model;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Counselling & engagement"
        title="Counselling delivery and student engagement"
        actions={<ExportButtons annexureKey="group_sessions" reportName="Group Counselling Summary" />}
      />

      <div className="avenues-grid-figures">
        <KpiFigure tone="ember" label="Groups formed" value={num(counselling.groupsFormed)} hint="Profile-based groups in the period." />
        <KpiFigure tone="positive" label="Sessions completed" value={num(counselling.completed)}>
          <Chip tone="positive">Completed</Chip>
        </KpiFigure>
        <KpiFigure tone="info" label="Sessions planned" value={num(counselling.planned)}>
          <Chip tone="info">Upcoming</Chip>
        </KpiFigure>
        <KpiFigure tone="violet" label="Students invited" value={num(counselling.invited)} hint="Across all group sessions." />
        <KpiFigure tone="positive" label="Students attended" value={num(counselling.attended)} hint="Recorded attendance." />
        <KpiFigure
          tone="ember"
          label="Attendance rate"
          value={`${counselling.attendanceRate}%`}
          hint={`${num(counselling.attended)} of ${num(counselling.invited)} invitations`}
        />
      </div>
      <PageRoleSummary>
        Counselling delivery — track group formation, attendance and engagement aggregates for your programme, then export group session summaries.
      </PageRoleSummary>

      <Card>
        <CardHead
          eyebrow="Group counselling"
          title="Session progress"
          description="Session status and attendance. Counsellor identity and discussion notes are not included in the client view."
          action={<ExportButtons annexureKey="group_sessions" reportName="Group Counselling Summary" showLabel={false} />}
        />
        <Table
          head={["Group", "Profile theme", "Institution", "Cohort", "Students", "Date", "Status", "Attendance", "Documentation"]}
          minWidth={940}
        >
          {counselling.groupRows.map((row) => (
            <tr key={row.group_ref} className="hover:bg-secondary/40">
              <Td className="font-medium">{row.group_ref}</Td>
              <Td className="text-muted-foreground">{row.profile_theme || "—"}</Td>
              <Td>{row.institution}</Td>
              <Td className="text-muted-foreground">{row.cohortLabel}</Td>
              <Td align="right">{num(row.member_count)}</Td>
              <Td className="whitespace-nowrap text-muted-foreground">{prettyDay(row.scheduled_date)}</Td>
              <Td>
                <Chip tone={STATUS_TONE[row.status] || "neutral"}>{row.statusLabel}</Chip>
              </Td>
              <Td align="right">
                {row.status === "completed" ? `${row.attendanceSummary} · ${row.attendancePercent}%` : "—"}
              </Td>
              <Td>
                <Chip tone={row.documentation_status === "submitted" ? "positive" : "caution"}>
                  {row.documentation_status === "submitted" ? "Submitted" : "Pending"}
                </Chip>
              </Td>
            </tr>
          ))}
          {counselling.groupRows.length === 0 && (
            <tr>
              <Td className="py-6 text-center text-muted-foreground">No group counselling records for the selected filters.</Td>
            </tr>
          )}
        </Table>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHead
            eyebrow="Individual guidance"
            title="Requests and referrals"
            description="Individual counselling follows an identified need, request or referral — it is not required for every student."
            action={<ExportButtons annexureKey="individual_requests" reportName="Individual Counselling Activity Summary" showLabel={false} />}
          />
          <div className="grid grid-cols-2 gap-2 px-4 py-3.5 sm:grid-cols-3">
            <KpiFigure tone="ember" label="Requests" value={num(counselling.requests.total)} />
            <KpiFigure tone="info" label="Referrals received" value={num(counselling.requests.referrals)} />
            <KpiFigure tone="violet" label="Scheduled" value={num(counselling.requests.scheduled)} />
            <KpiFigure tone="positive" label="Completed" value={num(counselling.requests.completed)} />
            <KpiFigure tone="caution" label="Pending" value={num(counselling.requests.pending)} />
            <KpiFigure
              tone={counselling.requests.escalated > 0 ? "critical" : "neutral"}
              label="Escalated"
              value={num(counselling.requests.escalated)}
              hint="Count only — case detail restricted."
            />
          </div>
          <div className="border-t border-border/70 px-4 py-2.5">
            <ProgressRow
              label="Average waiting time"
              value={counselling.requests.averageWaitingDays}
              denominator={counselling.requests.total}
              percent={Math.min(100, Math.round((counselling.requests.averageWaitingDays / 30) * 100))}
              note="Average recorded days between request and appointment, shown against a 30-day reference."
              tone="caution"
            />
          </div>
        </Card>

        <BreakdownCard
          eyebrow="Individual guidance"
          title="Request pipeline"
          description="Aggregate request status and referral source."
          tone="violet"
          dimensions={[
            { key: "status", label: "Status", data: counselling.requests.byStatus },
            { key: "source", label: "Referral source", data: counselling.requests.bySource },
            { key: "institution", label: "Institution", data: counselling.byInstitution },
            { key: "cohort", label: "Cohort", data: counselling.byCohort },
          ]}
          footnote="Individual case histories are not available in the client view."
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_1fr]">
        <Card>
          <CardHead
            eyebrow="Counsellor activity"
            title="Operational delivery by institution"
            description="Sessions delivered, requests processed and follow-ups closed. No confidential notes are included."
            action={<ExportButtons annexureKey="counsellor_activity" reportName="Counsellor Activity Report" showLabel={false} />}
          />
          <Table head={["Institution", "Group sessions", "Individual sessions", "Requests", "Follow-ups closed", "Students reached"]} minWidth={700}>
            {counselling.counsellors.map((row) => (
              <tr key={row.name}>
                <Td>{row.name}</Td>
                <Td align="right">{num(row.groupSessions)}</Td>
                <Td align="right">{num(row.sessions)}</Td>
                <Td align="right">{num(row.requests)}</Td>
                <Td align="right">{num(row.followUps)}</Td>
                <Td align="right">{num(row.reached)}</Td>
              </tr>
            ))}
            {counselling.counsellors.length === 0 && (
              <tr>
                <Td className="py-6 text-center text-muted-foreground">No counselling activity recorded for the selected filters.</Td>
              </tr>
            )}
          </Table>
        </Card>

        <Card>
          <CardHead eyebrow="Engagement" title="Student engagement and follow-up" description="Access, participation and the follow-up queue." />
          <div className="grid grid-cols-2 gap-2 px-4 py-3.5">
            <KpiFigure tone="info" label="Reports opened" value={num(counselling.engagement.reportViewed)}>
              <Chip tone="info">{counselling.engagement.reportViewedRate}% of base</Chip>
            </KpiFigure>
            <KpiFigure tone="ember" label="Counselling participation" value={num(counselling.engagement.participation)}>
              <Chip tone="ember">{counselling.engagement.participationRate}%</Chip>
            </KpiFigure>
            <KpiFigure tone="positive" label="Actively engaged" value={num(counselling.engagement.active)} />
            <KpiFigure tone="caution" label="Low engagement" value={num(counselling.engagement.low)} />
          </div>
          <div className="border-t border-border/70 px-4 py-3">
            <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Follow-up status</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Open", value: counselling.followUps.open, tone: "info" },
                { label: "Overdue", value: counselling.followUps.overdue, tone: "critical" },
                { label: "Awaiting", value: counselling.followUps.awaiting, tone: "violet" },
                { label: "Closed", value: counselling.followUps.closed, tone: "positive" },
              ].map((item) => (
                <KpiFigure key={item.label} tone={item.tone} label={item.label} value={num(item.value)} size="sm" className="px-2.5 py-2" />
              ))}
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHead
          eyebrow="Engagement trends"
          title="Group attendance over the reporting months"
          description="Completed sessions and recorded student attendances."
        />
        <div className="px-2 pb-2 pt-3">
          {model.monthly.length ? (
            <TrendChart
              data={model.monthly}
              height={210}
              series={[
                { key: "attendance", label: "Student attendances" },
                { key: "groups", label: "Group sessions completed" },
              ]}
            />
          ) : (
            <div className="px-3 py-8">
              <Empty title="No engagement history" description="No counselling activity is recorded for the selected filters." />
            </div>
          )}
        </div>
      </Card>

      <Note tone="critical" title="Confidentiality">
        Confidential individual counselling notes, safeguarding records and unrestricted case histories are not available
        in the client portal. Escalated cases appear as aggregate counts only.
      </Note>
    </div>
  );
}

export default ClientCounsellingPage;
