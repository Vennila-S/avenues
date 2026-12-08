"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { CalendarPlus, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { Segmented } from "@/components/counsellor/ui";
import { StudentFilters, emptyFilters } from "@/components/counsellor/students/StudentFilters";
import { ExportCaseload } from "@/components/counsellor/students/ExportCaseload";
import { StudentTable } from "@/components/counsellor/students/StudentTable";
import { JourneyBoard } from "@/components/counsellor/students/JourneyBoard";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { scopedStudents } from "@/lib/counsellor";
import { studentMatchesCareerFilters } from "@/lib/careerReport";
import { getMockStore, resetMockStore } from "@/lib/mockData";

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

  // Guarantee shared mock caseload is present for local demo / empty store.
  useEffect(() => {
    const store = getMockStore();
    if (!store.Student?.length) {
      resetMockStore({ counsellorEmail: (user as { email?: string } | null)?.email });
      refresh();
    }
  }, [user, refresh]);

  const caseload = useMemo(() => scopedStudents(allStudents, user), [allStudents, user]);

  const options = useMemo(() => {
    const unique = (values: Array<string | undefined>) => [...new Set(values.filter(Boolean))].sort() as string[];
    const districts = unique(caseload.map((student) => student.district));
    const districtBlocks: Record<string, string[]> = {};
    const institutionMeta: Record<string, { district?: string; block?: string }> = {};
    caseload.forEach((student) => {
      if (student.district && student.block) {
        const list = districtBlocks[student.district] || (districtBlocks[student.district] = []);
        if (!list.includes(student.block)) list.push(student.block);
      }
      if (student.school) {
        institutionMeta[student.school] = {
          district: student.district,
          block: student.block,
        };
      }
    });
    Object.values(districtBlocks).forEach((list) => list.sort());
    return {
      districts,
      districtBlocks,
      institutionMeta,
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
        const haystack = [
          student.full_name,
          student.student_ref,
          student.school,
          student.district,
          student.block,
          student.grade,
          student.email,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      if (
        !studentMatchesCareerFilters(student, {
          gradeBand: filters.gradeBand || "",
          stream: filters.stream || "",
          focus910: filters.focus910 || "all",
          cluster: filters.cluster || "",
        })
      ) {
        return false;
      }
      if (filters.district && student.district !== filters.district) return false;
      if (filters.cohort && student.cohort !== filters.cohort) return false;
      if (filters.institution && student.school !== filters.institution) return false;
      if (filters.block && student.block !== filters.block) return false;
      if (filters.grade && student.grade !== filters.grade) return false;
      if (filters.assessment && student.assessment_status !== filters.assessment) return false;
      if (filters.group && student.group_status !== filters.group) return false;
      if (filters.referral && student.referral_status !== filters.referral) return false;
      if (filters.pathway && student.pathway_status !== filters.pathway) return false;
      if (filters.followup && student.follow_up_status !== filters.followup) return false;
      if (filters.language && student.preferred_language !== filters.language) return false;
      if (filters.access === "yes" && !student.accessibility_support) return false;
      if (filters.access === "no" && student.accessibility_support) return false;
      return true;
    });
  }, [caseload, filters]);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Assigned students & profiles"
        title="Caseload"
        description="Every student in your overall counsellor scope, with district, cohort, profile and journey stage. Filter by district (and related geography) then export the matching records."
        actions={
          <>
            <ExportCaseload students={filtered} filters={filters} />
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
