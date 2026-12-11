"use client";

import { useClient } from "@/components/client/ClientProvider";
import { BreakdownCard } from "@/components/client/BreakdownCard";
import { DataDownload } from "@/components/client/DataDownload";
import { FreshnessStrip } from "@/components/client/FreshnessStrip";
import { Card, CardHead, Chip, Empty, Note, ProgressRow, RestrictedBlock, Table, Td } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { PercentBadge } from "@/components/common/InsetList";
import { num, pct } from "@/lib/client-model";
import { Sparkles } from "lucide-react";

function ClientMentorshipPage() {
  const { model } = useClient();
  if (!model.permissions?.views?.counselling) {
    return (
      <RestrictedBlock
        title="Mentorship monitoring is not assigned to this account"
        message="Mentorship and career exposure monitoring is available only where the programme has assigned counselling permissions."
      />
    );
  }
  const { mentorship } = model;
  const targetMet = mentorship.completed >= mentorship.target;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Counselling, Career Cell & mentorship"
        title="Mentorship and career exposure"
        description="Track mentorship and career-exposure events against the contract target — review participation and download the event list."
        actions={
          <DataDownload
            name="Mentorship events"
            description="Mentorship and career exposure events with participation"
            columns={[
              { key: "event_date", label: "Event date" },
              { key: "institution", label: "Institution" },
              { key: "cohort", label: "Cohort" },
              { key: "status", label: "Status" },
              { key: "planned", label: "Students invited" },
              { key: "attended", label: "Students attended" },
              { key: "attendance", label: "Attendance %" },
            ]}
            rows={mentorship.rows.map((row) => ({
              event_date: row.event_date,
              institution: row.institution,
              cohort: row.cohortLabel,
              status: row.statusLabel,
              planned: row.participants_planned,
              attended: row.participants_attended,
              attendance: row.attendanceRate,
            }))}
          />
        }
      />

      <FreshnessStrip note="Events are counted from recorded event dates inside the selected reporting period; the target is fixed by the contract." />

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHead
            eyebrow="Programme target"
            title="Completed events against the 12-event target"
            description="Only completed events count toward the target. Submitted or planned activity is never presented as achieved."
            action={<Chip tone={targetMet ? "positive" : "caution"}>{targetMet ? "Target met" : `${mentorship.remaining} to go`}</Chip>}
          />
          <div className="px-4 py-1">
            <ProgressRow
              label="Completed mentorship events"
              value={mentorship.completed}
              denominator={mentorship.target}
              percent={mentorship.againstTarget}
              note="Events recorded as completed in the source data."
              tone={targetMet ? "positive" : "caution"}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 border-t border-[#B35D2D]/20 px-4 py-3 sm:grid-cols-4">
            {[
              { label: "Planned", value: mentorship.planned },
              { label: "Upcoming", value: mentorship.upcoming },
              { label: "Cancelled", value: mentorship.cancelled },
              { label: "Institutions", value: mentorship.institutions },
            ].map((figure) => (
              <div key={figure.label} className="avenues-inset-card px-3 py-2.5">
                <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-[#4A2410]/70">{figure.label}</p>
                <p className="mt-1 font-heading text-[18px] font-semibold leading-none tabular-nums text-[#4A2410]">{num(figure.value)}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHead eyebrow="Participation" title="Invited and attended" description="Attendance is calculated against students invited to completed events." />
          <div className="divide-y divide-border/60 px-4 py-1">
            <ProgressRow
              label="Students attended"
              value={mentorship.attended}
              denominator={mentorship.invited}
              percent={mentorship.attendanceRate}
              note="Attendances at completed events against invitations issued."
              tone="positive"
            />
            <ProgressRow
              label="Institutions participating"
              value={mentorship.institutions}
              denominator={model.coverage.institutions}
              percent={pct(mentorship.institutions, model.coverage.institutions)}
              note="Institutions with at least one mentorship event."
              tone="info"
            />
          </div>
        </Card>
      </div>

      <BreakdownCard
        eyebrow="Event distribution"
        title="Where mentorship activity is taking place"
        description="Distribution of recorded events across the permitted scope."
        dimensions={[
          { key: "district", label: "District", data: mentorship.byDistrict },
          { key: "institution", label: "Institution", data: mentorship.byInstitution },
          { key: "cohort", label: "Cohort", data: mentorship.byCohort },
        ]}
        footnote="Counts of events, not students."
      />

      <Card>
        <CardHead eyebrow="Event register" title="Recorded mentorship and career exposure events" description="Institution, cohort, status and attendance for each recorded event." />
        {mentorship.rows.length === 0 ? (
          <div className="p-4">
            <Empty title="No mentorship events recorded" description="No event falls inside the selected reporting period and scope." />
          </div>
        ) : (
          <Table
            head={[
              { key: "date", label: "Event date" },
              { key: "institution", label: "Institution" },
              { key: "cohort", label: "Cohort" },
              { key: "status", label: "Status" },
              { key: "invited", label: "Invited", align: "right" },
              { key: "attended", label: "Attended", align: "right" },
              { key: "rate", label: "Attendance", align: "right" },
            ]}
            minWidth={760}
          >
            {mentorship.rows.map((row, index) => (
              <tr key={`${row.event_date}-${index}`}>
                <Td>{row.event_date || "—"}</Td>
                <Td className="font-medium">{row.institution}</Td>
                <Td>{row.cohortLabel}</Td>
                <Td>
                  <Chip tone={row.status === "completed" ? "positive" : row.status === "cancelled" ? "critical" : "caution"}>
                    {row.statusLabel}
                  </Chip>
                </Td>
                <Td align="right">{num(row.participants_planned)}</Td>
                <Td align="right">{num(row.participants_attended)}</Td>
                <Td align="right">
                  <PercentBadge value={row.attendanceRate} />
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card>
        <CardHead eyebrow="Recorded outcomes" title="Follow-through after mentorship activity" description="Only what the programme records; attendance alone is not treated as career progression." />
        <div className="grid gap-2.5 px-4 py-3 sm:grid-cols-3">
          {[
            { label: "Follow-up requests raised", value: mentorship.followUpRequests },
            { label: "Career cell guidance referrals", value: mentorship.guidanceReferrals },
            { label: "Districts covered", value: mentorship.districts },
          ].map((figure) => (
            <div key={figure.label} className="avenues-inset-card px-3 py-2.5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-[#4A2410]/70">{figure.label}</p>
              <p className="mt-1 font-heading text-[19px] font-semibold leading-none tabular-nums text-[#4A2410]">{num(figure.value)}</p>
            </div>
          ))}
        </div>
        <div className="px-4 pb-4">
          <Note tone="info" icon={Sparkles} title="Interpretation">
            Recorded outcomes are limited to follow-up and referral activity in the programme records. Longer-term career progression is not
            inferred from attendance.
          </Note>
        </div>
      </Card>
    </div>
  );
}

export default ClientMentorshipPage;
