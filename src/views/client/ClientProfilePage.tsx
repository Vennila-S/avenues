"use client";

import { Check, Lock, ShieldCheck, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { useClient } from "@/components/client/ClientProvider";
import { Card, CardHead, Chip, Empty, Note, Table, Td } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { num, prettyDateTime } from "@/lib/client-model";

const CAN = [
  "View programme dashboards and aggregated statistics",
  "Apply permitted filters and open analytical drill-downs",
  "View programme progress and impact indicators",
  "Generate permitted reports",
  "Download authorised PDF, Excel and CSV files",
];

const CANNOT = [
  "Edit or delete student records",
  "Verify registrations or approve corrections",
  "Upload identification documents",
  "Assign counsellors or schedule appointments",
  "Change assessment results or group attendance",
  "Create or delete users, or manage permissions",
  "Access equity, helpdesk, staffing, mentorship or governance modules",
];

const RESTRICTED = [
  "Raw psychometric assessment responses",
  "Confidential individual counselling notes",
  "Sensitive safeguarding information",
  "Unauthorised personal student details",
  "Restricted administrative records",
];

function ClientProfilePage() {
  const { user } = useAuth();
  const { model } = useClient();
  const history = useCollection(
    () => base44.entities.ClientReportLog.list({ sort: "-created_date", limit: 10 }),
    [],
  );

  const details = [
    { label: "Client organisation", value: user?.data?.organisation || "Avenues" },
    { label: "Client user name", value: user?.full_name || "Programme representative" },
    { label: "Designation", value: user?.data?.designation || "Authorised programme representative" },
    { label: "Registered email", value: user?.email || "—" },
    { label: "Assigned programme", value: "EKH-IYEP · East Khasi Hills District Integrated Youth Empowerment Programme" },
    { label: "Authorised geographical scope", value: (model.scope.districts || []).join(", ") || "East Khasi Hills District" },
    { label: "Account status", value: "Active" },
    { label: "Data last updated", value: prettyDateTime(model.meta.generatedAt) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Client profile & access"
        title="Account, scope and permissions"
        description="Your Client account, assigned programme scope, and a clear list of what this read-only role can see."
        actions={<Chip tone="positive">Read-only access</Chip>}
      />

      <div className="grid gap-4 xl:grid-cols-[1.1fr_1fr]">
        <Card>
          <CardHead eyebrow="Profile" title="Client account details" description="Account information held by the programme administrator." />
          <dl className="divide-y divide-border/60">
            {details.map((row) => (
              <div key={row.label} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4 py-2.5">
                <dt className="w-[210px] shrink-0 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {row.label}
                </dt>
                <dd className="min-w-0 flex-1 text-[11.5px] font-medium">{row.value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHead eyebrow="Permissions" title="What this role can do" />
            <ul className="space-y-1.5 px-4 py-3">
              {CAN.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[11.5px]">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span className="text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHead eyebrow="Restricted actions" title="Reserved for other roles" />
            <ul className="space-y-1.5 px-4 py-3">
              {CANNOT.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[11.5px]">
                  <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" aria-hidden="true" />
                  <span className="text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Card>
        <CardHead
          eyebrow="Confidentiality"
          title="Information that remains restricted"
          description="This information is confidential and is available only to authorised personnel."
        />
        <div className="grid gap-2 px-4 py-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {RESTRICTED.map((item) => (
            <div key={item} className="flex items-start gap-2 rounded-lg border border-border px-3 py-2 text-[11px] text-muted-foreground">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
              {item}
            </div>
          ))}
        </div>
        <div className="px-4 pb-3.5">
          <Note tone="info" title="Scope of the client view" icon={ShieldCheck}>
            Dashboards display aggregated or operational information only. Student-level assessment reports and
            confidential counselling records are never shown in the client workspace, and small groups are suppressed in
            demographic breakdowns.
          </Note>
        </div>
      </Card>

      <Card>
        <CardHead
          eyebrow="Audit trail"
          title="Your recent report activity"
          description="Report generation and download events are recorded for authorised audit review."
        />
        {history.loading ? (
          <p className="px-4 py-6 text-center text-[11.5px] text-muted-foreground">Loading activity…</p>
        ) : history.items.length === 0 ? (
          <div className="px-4 py-4">
            <Empty title="No report activity yet" description="Reports you generate or download will appear here." />
          </div>
        ) : (
          <Table head={["Report", "Period", "Status", "When"]} minWidth={560}>
            {history.items.map((entry) => (
              <tr key={entry.id}>
                <Td className="font-medium">{entry.report_name}</Td>
                <Td className="text-muted-foreground">{entry.period_label}</Td>
                <Td>
                  <Chip tone={entry.status === "downloaded" ? "positive" : entry.status === "restricted" ? "caution" : "info"}>
                    {entry.status}
                  </Chip>
                </Td>
                <Td className="whitespace-nowrap text-muted-foreground">{prettyDateTime(entry.created_date)}</Td>
              </tr>
            ))}
          </Table>
        )}
        <p className="px-4 py-2 text-[10px] text-muted-foreground">
          {num(history.items.length)} recorded events in your audit history.
        </p>
      </Card>
    </div>
  );
}

export default ClientProfilePage;
