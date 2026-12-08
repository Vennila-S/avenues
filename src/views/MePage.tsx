"use client";

import { CalendarCheck, GraduationCap, Layers, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { Loading } from "@/components/common/Loading";
import { AssessmentTrend } from "@/components/me/AssessmentTrend";
import { DistrictBars } from "@/components/me/DistrictBars";
import { ProgrammeCoverage } from "@/components/me/ProgrammeCoverage";
import { RecentAssessments } from "@/components/me/RecentAssessments";

function MePage() {
  const kpis = useCollection(async () => {
    const [students, assessments, sessions, activeProgrammes] = await Promise.all([
      base44.entities.Student.count({}),
      base44.entities.Assessment.count({}),
      base44.entities.Session.count({ status: "completed" }),
      base44.entities.Programme.count({ status: "active" }),
    ]);
    return [{ students, assessments, sessions, activeProgrammes }];
  }, []);

  const studentList = useCollection(() => base44.entities.Student.list({ limit: 500 }), []);
  const assessmentList = useCollection(
    () => base44.entities.Assessment.list({ sort: "-taken_date", limit: 500 }),
    [],
  );
  const programmes = useCollection(
    () => base44.entities.Programme.list({ sort: "-created_date", limit: 100 }),
    [],
  );

  const totals = kpis.items[0] || {};

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="M&E workspace"
        title="Monitoring & evaluation"
        description="Live programme insight across Meghalaya — reach, assessment throughput and counselling delivery."
      />

      {kpis.loading ? (
        <Loading label="Reading programme data…" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Students on record" value={totals.students ?? 0} hint="One shared record each" icon={GraduationCap} />
          <StatCard label="Assessments" value={totals.assessments ?? 0} hint="Psychometric results logged" icon={Sparkles} />
          <StatCard label="Sessions held" value={totals.sessions ?? 0} hint="Counselling completed" icon={CalendarCheck} />
          <StatCard label="Active programmes" value={totals.activeProgrammes ?? 0} hint="Running this term" icon={Layers} />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <AssessmentTrend items={assessmentList.items} />
        <DistrictBars items={studentList.items} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <ProgrammeCoverage items={programmes.items} />
        <RecentAssessments items={assessmentList.items} />
      </div>
    </div>
  );
}

export default MePage;
