"use client";

import { useParams } from "next/navigation";
import { useMemo } from "react";
import { Link } from "@/lib/router";
import { ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { Loading } from "@/components/common/Loading";
import { Chip, EmptyRow } from "@/components/counsellor/ui";
import { GuidanceBuilder } from "@/components/counsellor/guidance/GuidanceBuilder";
import { cohortLabel, guidanceLabelFor, labelFor, toneFor } from "@/lib/counsellor";

function CounsellorGuidanceDetailPage() {
  const routeParams = useParams();
  const { user } = useAuth();

  const studentRef = useMemo(() => {
    const raw = routeParams?.studentRef;
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (!value || value === "$studentRef") return "";
    try {
      return decodeURIComponent(String(value));
    } catch {
      return String(value);
    }
  }, [routeParams]);

  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const guidanceQ = useCollection(() => base44.entities.GuidanceRecord.list({ sort: "-updated_date", limit: 300 }), []);

  const student = useMemo(() => {
    if (!studentRef) return undefined;
    return studentsQ.items.find((row) => row.student_ref === studentRef || row.id === studentRef);
  }, [studentsQ.items, studentRef]);

  const record = useMemo(() => {
    if (!student) return null;
    const ref = student.student_ref || student.id;
    const kind = student.cohort === "ix_x" ? "stream_exploration" : "pathway_plan";
    return (
      guidanceQ.items.find((row) => row.student_ref === ref && row.kind === kind) ||
      guidanceQ.items.find((row) => row.student_ref === ref) ||
      null
    );
  }, [guidanceQ.items, student]);

  if (studentsQ.loading) return <Loading label="Preparing the guidance record…" />;

  if (!student) {
    return (
      <EmptyRow
        title="Student not found in your caseload"
        description="Guidance records can only be prepared for students assigned to you."
        action={
          <Link to="/counsellor/students" className="text-[11.5px] font-medium text-primary hover:underline">
            Back to assigned students
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <Link
        to="/counsellor/guidance"
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Pathway plans & stream guidance
      </Link>

      <div className="rounded-xl border border-border bg-card px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-primary">
              {guidanceLabelFor(student.cohort)} · {cohortLabel(student.cohort)}
            </p>
            <h1 className="mt-1 font-heading text-[22px] font-semibold leading-tight tracking-tight">
              {student.full_name}
            </h1>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              {student.student_ref} · {student.school} · {student.grade}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Chip tone={toneFor(record?.status || "draft")} dot>
              {record ? labelFor(record.status) : "Not started"}
            </Chip>
            <Link
              to="/counsellor/students/$studentRef"
              params={{ studentRef: student.student_ref || student.id }}
              className="rounded-full border border-border px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground hover:text-foreground"
            >
              Student profile
            </Link>
          </div>
        </div>
      </div>

      <GuidanceBuilder
        student={student}
        record={record}
        user={user}
        onSaved={() => {
          guidanceQ.refresh();
          studentsQ.refresh();
        }}
      />
    </div>
  );
}

export default CounsellorGuidanceDetailPage;
