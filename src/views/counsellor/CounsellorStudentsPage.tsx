"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { CalendarPlus, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { Segmented } from "@/components/counsellor/ui";
import { StudentFilters, emptyFilters } from "@/components/counsellor/students/StudentFilters";
import { StudentTable } from "@/components/counsellor/students/StudentTable";
import { JourneyBoard } from "@/components/counsellor/students/JourneyBoard";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { scopedStudents } from "@/lib/counsellor";

const VIEWS = [
  { key: "caseload", label: "Caseload" },
  { key: "journey", label: "Journey stages" },
];

function CounsellorStudentsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ ...emptyFilters });
  const [view, setView] = useState("caseload");

  const { items: allStudents, loading, refresh } = useCollection(
    () => base44.entities.Student.list({ sort: "full_name", limit: 400 }),
    [],
  );

  const caseload = useMemo(() => scopedStudents(allStudents, user), [allStudents, user]);

  const options = useMemo(() => {
    const unique = (values) => [...new Set(values.filter(Boolean))].sort();
    return {
      institutions: unique(caseload.map((student) => student.school)),
      blocks: unique(caseload.map((student) => student.block)),
      grades: unique(caseload.map((student) => student.grade)),
      clusters: unique(caseload.map((student) => student.interest_cluster)),
    };
  }, [caseload]);

  const filtered = useMemo(() => {
    const term = filters.q.trim().toLowerCase();
    return caseload.filter((student) => {
      if (term) {
        const haystack = [student.full_name, student.student_ref, student.school, student.grade, student.email]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      if (filters.cohort && student.cohort !== filters.cohort) return false;
      if (filters.institution && student.school !== filters.institution) return false;
      if (filters.block && student.block !== filters.block) return false;
      if (filters.grade && student.grade !== filters.grade) return false;
      if (filters.cluster && student.interest_cluster !== filters.cluster) return false;
      if (filters.assessment && student.assessment_status !== filters.assessment) return false;
      if (filters.group && student.group_status !== filters.group) return false;
      if (filters.referral && student.referral_status !== filters.referral) return false;
      if (filters.pathway && student.pathway_status !== filters.pathway) return false;
      if (filters.followup && student.follow_up_status !== filters.followup) return false;
      if (filters.language && student.preferred_language !== filters.language) return false;
      if (filters.access === "yes" && !student.accessibility_support) return false;
      if (filters.access === "no" && student.accessibility_support) return false;
      if (filters.mixed === "yes" && !student.profile_mixed) return false;
      if (filters.mixed === "no" && student.profile_mixed) return false;
      return true;
    });
  }, [caseload, filters]);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Assigned students & profiles"
        title="Caseload"
        description="Every student assigned to you, with their cohort, profile and journey stage. Individual counselling and pathway plans appear only where the cohort and the student's needs call for them."
        actions={
          <>
            <Link
              to="/counsellor/groups/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" /> Plan group session
            </Link>
            <Link
              to="/counsellor/followups"
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium hover:border-primary/50 hover:text-primary"
            >
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Follow-ups
            </Link>
          </>
        }
      />

      <OfflineNotice />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented options={VIEWS} value={view} onChange={setView} />
        <p className="text-[10.5px] text-muted-foreground">
          {loading ? "Loading caseload…" : `${caseload.length} students assigned to you`}
        </p>
      </div>

      <StudentFilters
        filters={filters}
        setFilters={setFilters}
        options={options}
        resultCount={filtered.length}
        total={caseload.length}
      />

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {view === "caseload" ? (
          <StudentTable students={filtered} />
        ) : (
          <div className="p-3">
            <JourneyBoard students={filtered} />
          </div>
        )}
      </div>

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        Student references identify records. Government identity numbers are not displayed in the portal, and raw
        assessment responses are never listed.
      </p>
    </div>
  );
}

export default CounsellorStudentsPage;
