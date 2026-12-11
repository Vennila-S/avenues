"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { ArrowUpRight, Compass, FileText } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { Chip, EmptyRow, Metric, Panel, Segmented } from "@/components/counsellor/ui";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { cohortShort, fmtDate, labelFor, scopedStudents, toneFor } from "@/lib/counsellor";

const TABS = [
  { key: "stream", label: "Stream & subject mapping (IX–X)" },
  { key: "pathway", label: "Career pathway plans (XI+)" },
];

export function CounsellorGuidancePage() {
  const { user } = useAuth();
  const [tab, setTab] = useState("stream");

  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const guidanceQ = useCollection(() => base44.entities.GuidanceRecord.list({ sort: "-updated_date", limit: 300 }), []);

  const caseload = useMemo(() => scopedStudents(studentsQ.items, user), [studentsQ.items, user]);
  const refs = useMemo(() => new Set(caseload.map((student) => student.student_ref)), [caseload]);
  const records = useMemo(() => guidanceQ.items.filter((record) => refs.has(record.student_ref)), [guidanceQ.items, refs]);

  const kind = tab === "stream" ? "stream_exploration" : "pathway_plan";
  const cohortStudents = useMemo(
    () => caseload.filter((student) => (tab === "stream" ? student.cohort === "ix_x" : student.cohort !== "ix_x")),
    [caseload, tab],
  );
  const kindRecords = useMemo(() => records.filter((record) => record.kind === kind), [records, kind]);
  const withRecord = new Set(kindRecords.map((record) => record.student_ref));
  const notStarted = cohortStudents.filter((student) => !withRecord.has(student.student_ref));

  const stats = useMemo(
    () => ({
      eligible: cohortStudents.length,
      generated: kindRecords.length,
      shared: kindRecords.filter((record) => ["shared", "acknowledged", "action_started", "in_progress", "completed"].includes(record.status)).length,
      acknowledged: kindRecords.filter((record) => ["acknowledged", "action_started", "in_progress", "completed"].includes(record.status)).length,
      actioned: kindRecords.filter((record) => ["action_started", "in_progress"].includes(record.status)).length,
      completed: kindRecords.filter((record) => record.status === "completed").length,
    }),
    [cohortStudents, kindRecords],
  );

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Counsellor workspace" title="Pathway & stream guidance" />

      <OfflineNotice />

      <Segmented options={TABS} value={tab} onChange={setTab} />

      <div className="avenues-grid-kpi">
        <Metric label="Eligible students" value={stats.eligible} hint={tab === "stream" ? "Classes IX–X" : "Classes XI–XII and College"} icon={Compass} tone="ember" />
        <Metric label="Records generated" value={stats.generated} hint={`${stats.shared} shared with students`} icon={FileText} tone="info" />
        <Metric label="Acknowledged" value={stats.acknowledged} hint="Student received or discussed the plan" icon={FileText} tone="violet" />
        <Metric label="Action underway" value={stats.actioned} hint={`${stats.completed} completed`} icon={Compass} tone="positive" />
      </div>
      <PageRoleSummary>
        Stream and pathway guidance — generate, share and follow stream mapping or career pathway plans for eligible students in your caseload.
      </PageRoleSummary>

      <Panel
        eyebrow="Register"
        title={tab === "stream" ? "Stream & subject mapping reports" : "Career pathway plans"}
        dense
      >
        {kindRecords.length === 0 ? (
          <div className="p-4">
            <EmptyRow
              title={tab === "stream" ? "No stream mapping reports yet" : "No pathway plans yet"}
              description={
                tab === "stream"
                  ? "Pick a Class IX–X student → review info → edit stream recommendations → pick subjects → save & download."
                  : "Start with a student in Classes XI–XII or College. Plans can offer several realistic options rather than one recommendation."
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                  <th className="px-4 py-2 font-semibold">Student</th>
                  <th className="px-3 py-2 font-semibold">Institution</th>
                  <th className="px-3 py-2 font-semibold">Cohort</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">Updated</th>
                  <th className="px-3 py-2 font-semibold" aria-label="Open" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {kindRecords.map((record) => (
                  <tr key={record.id} className="transition-colors hover:bg-secondary/30">
                    <td className="px-4 py-2.5">
                      <Link
                        to="/counsellor/guidance/$studentRef"
                        params={{ studentRef: record.student_ref }}
                        className="text-[11.5px] font-medium hover:text-primary"
                      >
                        {record.student_name}
                      </Link>
                      <p className="text-[9.5px] tabular-nums text-muted-foreground">{record.student_ref}</p>
                    </td>
                    <td className="px-3 py-2.5 text-[11px]">{record.institution || "—"}</td>
                    <td className="px-3 py-2.5 text-[10.5px]">{cohortShort(record.cohort)}</td>
                    <td className="px-3 py-2.5">
                      <Chip tone={toneFor(record.status)} dot>
                        {labelFor(record.status)}
                      </Chip>
                    </td>
                    <td className="px-3 py-2.5 text-[10.5px] tabular-nums text-muted-foreground">
                      {fmtDate(record.updated_on || record.updated_date)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Link
                        to="/counsellor/guidance/$studentRef"
                        params={{ studentRef: record.student_ref }}
                        aria-label={`Open ${record.student_name}`}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-border text-muted-foreground hover:border-primary/50 hover:text-primary"
                      >
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel
        eyebrow="Not started"
        title={tab === "stream" ? "Class IX–X students without mapping yet" : "Students without a pathway plan"}
        description="Only eligible cohorts appear here. Class IX–X get stream & subject mapping; XI+ get pathway plans."
      >
        {notStarted.length === 0 ? (
          <p className="text-[11.5px] text-muted-foreground">Every eligible student has a record. Nothing is outstanding.</p>
        ) : (
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {notStarted.slice(0, 8).map((student) => (
              <li key={student.id}>
                <Link
                  to="/counsellor/guidance/$studentRef"
                  params={{ studentRef: student.student_ref || student.id }}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-2.5 py-1.5 transition-colors hover:border-primary/40 hover:bg-secondary/40"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[11.5px] font-medium">{student.full_name}</span>
                    <span className="block truncate text-[9.5px] text-muted-foreground">
                      {student.school} · {cohortShort(student.cohort)}
                    </span>
                  </span>
                  <span className="shrink-0 text-[10px] font-medium text-primary">Start</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        Pathway plan tracking supports Annexure F reporting: eligible students, plans generated, shared, acknowledged and
        actioned.
      </p>
    </div>
  );
}

export default CounsellorGuidancePage;
