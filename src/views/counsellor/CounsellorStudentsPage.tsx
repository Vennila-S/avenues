"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { CalendarPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { Segmented } from "@/components/counsellor/ui";
import { StudentFilters, emptyFilters } from "@/components/counsellor/students/StudentFilters";
import { StudentTable } from "@/components/counsellor/students/StudentTable";
import { JourneyBoard } from "@/components/counsellor/students/JourneyBoard";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { DownloadMenu, type DownloadFormat } from "@/components/counsellor/DownloadMenu";
import { scopedStudents } from "@/lib/counsellor";
import { studentMatchesCareerFilters } from "@/lib/careerReport";
import { exportCaseloadInFormat } from "@/lib/counsellorReportExports";
import { getMockStore, resetMockStore } from "@/lib/mockData";
import { hasRbacPermission } from "@/lib/rbac";

const VIEWS = [
  { key: "caseload", label: "Caseload" },
  { key: "journey", label: "Journey stages" },
];

function CounsellorStudentsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ ...emptyFilters });
  const [view, setView] = useState("caseload");
  const [exporting, setExporting] = useState<DownloadFormat | null>(null);

  const { items: allStudents, loading, refresh } = useCollection(
    () => base44.entities.Student.list({ sort: "full_name", limit: 400 }),
    [],
  );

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
      return true;
    });
  }, [caseload, filters]);

  async function handleExport(format: DownloadFormat) {
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    if (exporting) return;
    setExporting(format);
    try {
      const result = await exportCaseloadInFormat({ students: filtered, filters, format });
      toast.success(`Downloaded ${result.filename} · ${result.count} record(s)`);
    } catch (error) {
      console.error(error);
      toast.error("Could not export the caseload.");
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Counsellor workspace"
        title="Assigned students"
        description={
          loading
            ? "Loading…"
            : `${caseload.length} in your scope — search the list, open a student profile, plan a group, or jump to follow-ups and export.`
        }
        actions={
          <>
            <DownloadMenu onDownload={handleExport} busy={exporting} disabled={loading} />
            <Link
              to="/counsellor/groups/new"
              className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2.5 text-[11px] font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" /> Plan group
            </Link>
            <Link
              to="/counsellor/followups"
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-[11px] font-medium hover:border-primary/50 hover:text-primary"
            >
              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Follow-ups
            </Link>
          </>
        }
      />

      <OfflineNotice />

      <StudentFilters
        compact
        filters={filters}
        setFilters={setFilters}
        options={options}
        resultCount={filtered.length}
        total={caseload.length}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented options={VIEWS} value={view} onChange={setView} />
      </div>

      {view === "caseload" ? (
        <section className="avenues-surface relative overflow-hidden">
          <span className="absolute inset-y-0 left-0 w-1.5 bg-[#B35D2D]" aria-hidden="true" />
          <div className="avenues-inset-card m-3 overflow-hidden sm:m-4">
            <StudentTable students={filtered} />
          </div>
        </section>
      ) : (
        <section className="avenues-surface relative overflow-hidden p-3.5 sm:p-4">
          <span className="absolute inset-y-0 left-0 w-1.5 bg-[#B35D2D]" aria-hidden="true" />
          <div className="pl-2 sm:pl-3">
            <JourneyBoard students={filtered} />
          </div>
        </section>
      )}
    </div>
  );
}

export default CounsellorStudentsPage;
