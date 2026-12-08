"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { Chip, EmptyRow, Panel, Segmented } from "@/components/counsellor/ui";
import { getContentRows } from "@/lib/counsellor-content";

const STEPS = [
  { key: "student", label: "Student" },
  { key: "cluster", label: "Cluster" },
  { key: "roles", label: "Roles" },
  { key: "college", label: "College" },
  { key: "entrance", label: "Entrance exam" },
];

export function EditReportMock() {
  const [step, setStep] = useState("student");
  const careers = useMemo(() => getContentRows("career"), []);
  const colleges = useMemo(() => getContentRows("college"), []);
  const exams = useMemo(() => getContentRows("entrance"), []);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Edit report"
        title="Action plan / edit report"
        description="Counsellor flow for student → cluster → roles → college → entrance exam, using the guidance catalogues."
        actions={<Chip tone="caution">Mock flow</Chip>}
      />

      <Segmented options={STEPS} value={step} onChange={setStep} />

      {step === "student" && (
        <Panel eyebrow="Step 1" title="Select student" description="Use your assigned caseload, then continue to cluster and role recommendations.">
          <EmptyRow
            title="Choose a student"
            description="Open Assigned students to pick someone, then return here to build the plan."
          />
        </Panel>
      )}

      {step === "cluster" && (
        <Panel eyebrow="Step 2" title="Career clusters" description="Clusters from the Career Library catalogue.">
          <div className="space-y-2">
            {[...new Set(careers.map((row) => row.clusterName).filter(Boolean))].map((name) => (
              <div key={name} className="rounded-lg border border-border bg-card px-3 py-2.5 text-[12.5px] font-medium">
                {name}
              </div>
            ))}
          </div>
        </Panel>
      )}

      {step === "roles" && (
        <Panel eyebrow="Step 3" title="Roles" description="Role options from Career Library.">
          <div className="space-y-2">
            {careers.map((row) => (
              <div key={row.id} className="rounded-lg border border-border bg-card px-3 py-2.5">
                <p className="text-[12.5px] font-semibold">{row.roleName}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{row.roleShortDescription}</p>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {step === "college" && (
        <Panel eyebrow="Step 4" title="College options" description="College Library records for the selected pathway.">
          <div className="space-y-2">
            {colleges.map((row) => (
              <div key={row.id} className="rounded-lg border border-border bg-card px-3 py-2.5">
                <p className="text-[12.5px] font-semibold">{row.collegeName}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {[row.cityDistrict, row.state, row.nirfRanking].filter(Boolean).join(" · ")}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {step === "entrance" && (
        <Panel eyebrow="Step 5" title="Entrance exams" description="Exam Corner records linked to the plan.">
          <div className="space-y-2">
            {exams.map((row) => (
              <div key={row.id} className="rounded-lg border border-border bg-card px-3 py-2.5">
                <p className="text-[12.5px] font-semibold">{row.examName}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {[row.stream, row.level, row.conductingBody].filter(Boolean).join(" · ")}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
