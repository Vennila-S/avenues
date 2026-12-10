"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  History,
  Lock,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { downloadStudentAssessmentPdf } from "@/lib/studentAssessmentEngine";
import { REPORT_PDF_LANGUAGES, normalizeReportLang, type ReportPdfLangCode } from "@/lib/reportLanguages";
import { formatDate } from "@/lib/format";
import { COHORTS } from "@/lib/counsellor";
import { MACRO_PROFILES, effectiveMacroOf } from "@/lib/macroProfiling";

export default function SuperAdminAssignmentsView() {
  const { sa, students, assessments, requests, sessions, groups, guidance, followUps, mutate } = useSuperAdmin();

  const counsellors = useMemo(
    () => (sa.accounts || []).filter((a: any) => a.workspace === "counsellor"),
    [sa.accounts],
  );
  const assignments = sa.assignments || [];
  const modules = sa.assessmentModules || [];
  const settings = sa.programmeSettings || {};

  const [selectedCounsellorEmail, setSelectedCounsellorEmail] = useState(
    counsellors[0]?.email || "counsellor@demo.avenues.local",
  );
  const [selectedRefs, setSelectedRefs] = useState<string[]>([]);
  const [dossierStudentRef, setDossierStudentRef] = useState<string | null>(null);
  const [dossierPdfLang, setDossierPdfLang] = useState<ReportPdfLangCode>("en");

  // Same filter set counsellors use when shortlisting students (GroupBuilder / caseload).
  const [query, setQuery] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [blockFilter, setBlockFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [cohortFilter, setCohortFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [macroFilter, setMacroFilter] = useState("all");
  const [groupFilter, setGroupFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [counModal, setCounModal] = useState(false);
  const [newCoun, setNewCoun] = useState({
    full_name: "",
    email: "",
    qualification: "M.Sc. Counselling Psychology",
    career_cell: "Shillong Career Cell",
    languages: "English, Khasi",
  });

  const districts = useMemo(() => [...new Set(students.map((s) => s.district).filter(Boolean))].sort(), [students]);
  const blocks = useMemo(() => {
    return [...new Set(
      students
        .filter((s) => districtFilter === "all" || s.district === districtFilter)
        .map((s) => s.block)
        .filter(Boolean),
    )].sort();
  }, [students, districtFilter]);
  const schools = useMemo(() => {
    return [...new Set(
      students
        .filter(
          (s) =>
            (districtFilter === "all" || s.district === districtFilter) &&
            (blockFilter === "all" || s.block === blockFilter),
        )
        .map((s) => s.school)
        .filter(Boolean),
    )].sort();
  }, [students, districtFilter, blockFilter]);
  const grades = useMemo(() => {
    return [...new Set(
      students
        .filter((s) => cohortFilter === "all" || s.cohort === cohortFilter)
        .map((s) => s.grade)
        .filter(Boolean),
    )].sort();
  }, [students, cohortFilter]);

  const enrichedStudents = useMemo(() => {
    return students.map((s) => {
      const ref = s.student_ref;
      const stuAssessments = assessments.filter((a) => a.student_ref === ref || a.student_id === s.id);
      const stuSessions = sessions.filter((ses) => ses.student_ref === ref || ses.student_id === s.id);
      const stuRequests = requests.filter((r) => r.student_ref === ref);
      const stuGroups = groups.filter((g) => Array.isArray(g.member_refs) && g.member_refs.includes(ref));
      const stuGuidance = guidance.filter((g) => g.student_ref === ref);
      const stuFollowUps = followUps.filter((f) => f.student_ref === ref);
      const eligible = s.registration_status === "verified" && s.assessment_status === "completed";
      const totalHistoryCount =
        stuAssessments.length + stuSessions.length + stuRequests.length + stuGroups.length + stuGuidance.length;
      return {
        ...s,
        eligible,
        stuAssessments,
        stuSessions,
        stuRequests,
        stuGroups,
        stuGuidance,
        stuFollowUps,
        totalHistoryCount,
      };
    });
  }, [students, assessments, sessions, requests, groups, guidance, followUps]);

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedStudents.filter((s) => {
      const qOk =
        !q ||
        `${s.full_name} ${s.student_ref} ${s.school} ${s.district} ${s.block} ${s.counsellor_name || ""}`
          .toLowerCase()
          .includes(q);
      const dOk = districtFilter === "all" || s.district === districtFilter;
      const bOk = blockFilter === "all" || s.block === blockFilter;
      const scOk = schoolFilter === "all" || s.school === schoolFilter;
      const cOk = cohortFilter === "all" || s.cohort === cohortFilter;
      const gOk = gradeFilter === "all" || s.grade === gradeFilter;
      const macroOk =
        macroFilter === "all" || effectiveMacroOf(s)?.key === macroFilter;
      const grpOk =
        groupFilter === "all" ||
        s.stuGroups.some((g: any) => g.group_ref === groupFilter);
      return qOk && dOk && bOk && scOk && cOk && gOk && macroOk && grpOk;
    });
  }, [
    enrichedStudents,
    query,
    districtFilter,
    blockFilter,
    schoolFilter,
    cohortFilter,
    gradeFilter,
    macroFilter,
    groupFilter,
  ]);

  const paged = filteredStudents.slice((page - 1) * pageSize, page * pageSize);
  const eligibleOnPageRefs = paged.filter((s) => s.eligible).map((s) => s.student_ref);
  const allEligibleOnPageSelected =
    eligibleOnPageRefs.length > 0 && eligibleOnPageRefs.every((ref) => selectedRefs.includes(ref));

  function toggleSelect(ref: string) {
    setSelectedRefs((prev) => (prev.includes(ref) ? prev.filter((x) => x !== ref) : [...prev, ref]));
  }

  function toggleSelectAllPage() {
    if (allEligibleOnPageSelected) {
      setSelectedRefs((prev) => prev.filter((ref) => !eligibleOnPageRefs.includes(ref)));
    } else {
      setSelectedRefs((prev) => [...new Set([...prev, ...eligibleOnPageRefs])]);
    }
  }

  function selectAllMatchingEligible() {
    const refs = filteredStudents.filter((s) => s.eligible).map((s) => s.student_ref);
    if (!refs.length) {
      toast.info("No eligible (M&E verified + assessment completed) students match your filters.");
      return;
    }
    setSelectedRefs(refs);
    toast.success(`Selected ${refs.length} eligible student(s) in current group filter.`);
  }

  function assignStudentsToCounsellor(targetRefs: string[]) {
    const coun = counsellors.find((c: any) => c.email === selectedCounsellorEmail);
    if (!coun) {
      toast.error("Please select an active counsellor first.");
      return;
    }
    const eligibleTargets = enrichedStudents.filter(
      (s) => targetRefs.includes(s.student_ref) && s.eligible,
    );
    if (!eligibleTargets.length) {
      toast.error("Select at least one eligible student (M&E verified + 106Q assessment completed).");
      return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    mutate(
      eligibleTargets.length > 1 ? "Assigned counsellor to student group" : "Assigned counsellor to student",
      eligibleTargets.length > 1
        ? `${eligibleTargets.map((s) => s.student_ref).join(", ")} -> ${coun.full_name}`
        : `${eligibleTargets[0].student_ref} (${eligibleTargets[0].full_name})`,
      `Assigned to ${coun.full_name} · All prior assessments, reports, 1-on-1 & group sessions, plans & follow-ups carried forward`,
      (state, store) => {
        eligibleTargets.forEach((stu) => {
          const prevCoach = stu.counsellor_name || "Unassigned";
          const target = (store.Student || []).find((s: any) => s.student_ref === stu.student_ref);
          if (target) {
            if (prevCoach !== "Unassigned" && prevCoach !== coun.full_name) {
              target.previous_counsellor_name = prevCoach;
              target.reassigned_on = todayStr;
            }
            target.counsellor_email = coun.email;
            target.counsellor_name = coun.full_name;
          }

          // Carry forward active AND completed requests/sessions/follow-ups to the new counsellor while preserving original coach name
          (store.CounsellingRequest || []).forEach((r: any) => {
            if (r.student_ref === stu.student_ref) {
              if (r.counsellor_name && r.counsellor_name !== coun.full_name && !r.previous_counsellor_name) {
                r.previous_counsellor_name = r.counsellor_name;
              }
              r.counsellor_email = coun.email;
              r.counsellor_name = coun.full_name;
            }
          });
          (store.Session || []).forEach((sess: any) => {
            if (sess.student_ref === stu.student_ref) {
              if (sess.counsellor_name && sess.counsellor_name !== coun.full_name && !sess.previous_counsellor_name) {
                sess.previous_counsellor_name = sess.counsellor_name;
              }
              sess.counsellor_email = coun.email;
              sess.counsellor_name = coun.full_name;
            }
          });
          (store.FollowUp || []).forEach((fu: any) => {
            if (fu.student_ref === stu.student_ref) {
              if (fu.counsellor_name && fu.counsellor_name !== coun.full_name && !fu.previous_counsellor_name) {
                fu.previous_counsellor_name = fu.counsellor_name;
              }
              fu.counsellor_email = coun.email;
              fu.counsellor_name = coun.full_name;
            }
          });
          (store.GuidanceRecord || []).forEach((gr: any) => {
            if (gr.student_ref === stu.student_ref) {
              if (gr.counsellor_name && gr.counsellor_name !== coun.full_name && !gr.original_counsellor_name) {
                gr.original_counsellor_name = gr.counsellor_name || prevCoach;
              }
              gr.counsellor_email = coun.email;
              gr.counsellor_name = coun.full_name;
            }
          });

          if (!Array.isArray(store._notifications)) store._notifications = [];
          store._notifications.unshift({
            id: `not-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            student_ref: stu.student_ref,
            title: prevCoach === "Unassigned" ? "Career counsellor assigned" : "Career counsellor reassigned",
            message:
              prevCoach === "Unassigned"
                ? `${coun.full_name} has been assigned as your career coach.`
                : `${coun.full_name} is now your assigned career coach (reassigned from ${prevCoach}). All your prior assessment reports & session records are carried forward.`,
            type: "counselling",
            read: false,
            timestamp: new Date().toISOString(),
          });

          const existing = state.assignments.find((a: any) => a.student_ref === stu.student_ref);
          const histEntry = {
            from: prevCoach,
            to: coun.full_name,
            on: todayStr,
            carried_reports: stu.stuAssessments.length,
            carried_sessions: stu.stuSessions.length + stu.stuGroups.length,
            carried_plans: stu.stuGuidance.length,
          };
          if (existing) {
            existing.previous_counsellor = prevCoach;
            existing.counsellor_name = coun.full_name;
            existing.counsellor_email = coun.email;
            existing.assigned_on = todayStr;
            existing.history_count = Math.max(stu.totalHistoryCount, (existing.history_count || 1) + 1);
            existing.transfer_log = [histEntry, ...(existing.transfer_log || [])];
          } else {
            state.assignments.unshift({
              id: `asgn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              student_ref: stu.student_ref,
              student_name: stu.full_name,
              institution: stu.school,
              previous_counsellor: prevCoach,
              counsellor_name: coun.full_name,
              counsellor_email: coun.email,
              assigned_on: todayStr,
              history_count: stu.totalHistoryCount || 1,
              transfer_log: [histEntry],
            });
          }
        });
      },
    );

    setSelectedRefs([]);
    toast.success(
      `${eligibleTargets.length} student(s) assigned to ${coun.full_name}. All prior assessment reports & counselling records are carried forward.`,
    );
  }

  function handleCreateCounsellor(e: React.FormEvent) {
    e.preventDefault();
    if (!newCoun.full_name.trim() || !newCoun.email.trim()) return;
    mutate(
      "Created counsellor account",
      `${newCoun.full_name} (${newCoun.email})`,
      `Cell: ${newCoun.career_cell} · Languages: ${newCoun.languages}`,
      (state, store) => {
        const roleMeta = {
          qualification: newCoun.qualification,
          career_cell: newCoun.career_cell,
          institution: newCoun.career_cell,
          languages: newCoun.languages,
        };
        const created = {
          id: `acc-${Date.now()}`,
          full_name: newCoun.full_name.trim(),
          email: newCoun.email.trim(),
          workspace: "counsellor",
          scope: `${newCoun.career_cell.trim() || "District Career Cell"} · ${newCoun.languages}`,
          role_meta: roleMeta,
          active: true,
          last_login: "Ready to sign in",
        };
        state.accounts.unshift(created);
        store.User.unshift({
          id: created.id,
          email: created.email,
          full_name: created.full_name,
          role: "counsellor",
          workspace: "counsellor",
          data: roleMeta,
        });
      },
    );
    setCounModal(false);
    setNewCoun({
      full_name: "",
      email: "",
      qualification: "M.Sc. Counselling Psychology",
      career_cell: "Shillong Career Cell",
      languages: "English, Khasi",
    });
    toast.success("Counsellor account created & added to workload table");
  }

  function toggleModule(id: string, patch: Record<string, any>, detail: string) {
    const mod = modules.find((m: any) => m.id === id);
    mutate(
      "Updated assessment module settings",
      mod?.name || id,
      detail,
      (state) => {
        state.assessmentModules = state.assessmentModules.map((m: any) =>
          m.id === id ? { ...m, ...patch } : m,
        );
      },
    );
    toast.success(`${mod?.name}: ${detail}`);
  }

  function toggleRetakeSetting(val: boolean) {
    mutate(
      "Updated assessment assignment policy",
      "Assessment Retake Policy",
      `Retakes set to ${val ? "allowed" : "restricted"}`,
      (state) => {
        state.programmeSettings.retakeAllowed = val;
      },
    );
    toast.success(`Retake policy: ${val ? "Allowed" : "Restricted"}`);
  }

  const dossierStudent = useMemo(
    () => (dossierStudentRef ? enrichedStudents.find((s) => s.student_ref === dossierStudentRef) || null : null),
    [dossierStudentRef, enrichedStudents],
  );
  const dossierAssignment = useMemo(
    () => (dossierStudentRef ? assignments.find((a: any) => a.student_ref === dossierStudentRef) || null : null),
    [dossierStudentRef, assignments],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin · Group assignments & modules"
        title="Profile-based group assignment, carry-forward history & assessments"
        description="Filter verified & assessed students by cohort, district, block, institution or macro profile to assign groups to a counsellor. Reassignment carries forward every prior report, session and plan."
        actions={
          <Button onClick={() => setCounModal(true)}>
            <UserPlus className="mr-1.5 h-4 w-4" /> Create counsellor account
          </Button>
        }
      />

      {/* Counsellor Workload Summary */}
      <SectionCard
        title={`Counsellor workload monitor (${counsellors.length})`}
        description="Live caseload, pending session requests, completed sessions and open follow-ups per counsellor"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-2.5">Counsellor</th>
                <th>Cell / Languages</th>
                <th>Assigned Students</th>
                <th>Open Requests</th>
                <th>Completed Sessions</th>
                <th>Open Follow-ups</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {counsellors.map((c: any) => {
                const emailLower = String(c.email || "").toLowerCase();
                const assignedCount = students.filter((s) => String(s.counsellor_email || "").toLowerCase() === emailLower).length;
                const reqCount = requests.filter((r) => String(r.counsellor_email || "").toLowerCase() === emailLower && r.status !== "completed" && r.status !== "closed").length;
                const compCount = sessions.filter((s) => String(s.counsellor_email || "").toLowerCase() === emailLower && s.status === "completed").length;
                const fuCount = followUps.filter((f) => String(f.counsellor_email || "").toLowerCase() === emailLower && f.status !== "closed").length;
                return (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="py-2.5">
                      <p className="font-semibold">{c.full_name}</p>
                      <p className="text-[11px] text-muted-foreground">{c.email}</p>
                    </td>
                    <td className="text-muted-foreground">{c.scope}</td>
                    <td className="font-semibold">{assignedCount}</td>
                    <td>{reqCount}</td>
                    <td className="font-semibold text-emerald-700">{compCount}</td>
                    <td>{fuCount}</td>
                    <td><Badge variant={c.active ? "default" : "secondary"}>{c.active ? "Active" : "Inactive"}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Counsellor-Formed Profile Groups Sync */}
      <SectionCard
        title={`Counsellor-formed profile groups (${groups.length})`}
        description="Groups created by counsellors from psychometric profiles + district/block/institution. Click any group to load its members below for assignment or reassignment."
      >
        {groups.length === 0 ? (
          <p className="py-3 text-xs text-muted-foreground">No profile-based counselling groups formed yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((grp: any) => {
              const active = groupFilter === grp.group_ref;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => {
                    setGroupFilter(active ? "all" : grp.group_ref);
                    setPage(1);
                  }}
                  className={`rounded-xl border p-3.5 text-left text-xs transition-colors ${
                    active ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-semibold text-primary">{grp.group_ref}</span>
                    <Badge variant={grp.status === "completed" ? "default" : "secondary"}>{grp.status}</Badge>
                  </div>
                  <p className="mt-1 font-semibold text-foreground">{grp.name}</p>
                  <p className="mt-0.5 text-muted-foreground">
                    {grp.profile_theme || "Profile Cohort"} · {grp.institution}
                  </p>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {(grp.member_refs || []).length} student(s) · Coach: {grp.counsellor_name || "Assigned"}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </SectionCard>

      {/* Group / Cohort Filter & Bulk Assignment Section */}
      <SectionCard
        title="Group students by profile & assign / reassign counsellor"
        description="Filter by cohort, district, block, institution, class or macro profile — same shortlist counsellors use — then assign or reassign students together."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Target counsellor for assignment"
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
              value={selectedCounsellorEmail}
              onChange={(e) => setSelectedCounsellorEmail(e.target.value)}
            >
              {counsellors.map((c: any) => (
                <option key={c.id} value={c.email}>
                  {c.full_name} ({c.scope})
                </option>
              ))}
            </select>
            <Button
              size="sm"
              disabled={selectedRefs.length === 0}
              onClick={() => assignStudentsToCounsellor(selectedRefs)}
            >
              <Users className="mr-1.5 h-3.5 w-3.5" /> Assign selected ({selectedRefs.length})
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <FilterBar
            searchValue={query}
            onSearchChange={(v) => { setQuery(v); setPage(1); }}
            searchPlaceholder="Search by name, student reference or institution"
            selects={[
              {
                key: "cohort",
                label: "Cohort",
                value: cohortFilter,
                onChange: (v) => {
                  setCohortFilter(v);
                  setGradeFilter("all");
                  setPage(1);
                },
                options: COHORTS.map((c) => ({ value: c.key, label: c.label })),
              },
              {
                key: "district",
                label: "District",
                value: districtFilter,
                onChange: (v) => {
                  setDistrictFilter(v);
                  setBlockFilter("all");
                  setSchoolFilter("all");
                  setPage(1);
                },
                options: districts.map((d) => ({ value: d, label: d })),
              },
              {
                key: "block",
                label: "Block",
                value: blockFilter,
                onChange: (v) => {
                  setBlockFilter(v);
                  setSchoolFilter("all");
                  setPage(1);
                },
                options: blocks.map((b) => ({ value: b, label: b })),
              },
              {
                key: "school",
                label: "Institution",
                value: schoolFilter,
                onChange: (v) => { setSchoolFilter(v); setPage(1); },
                options: schools.map((s) => ({ value: s, label: s })),
              },
              {
                key: "grade",
                label: "Class",
                value: gradeFilter,
                onChange: (v) => { setGradeFilter(v); setPage(1); },
                options: grades.map((g) => ({ value: g, label: g })),
              },
              {
                key: "macro",
                label: "Macro profile",
                value: macroFilter,
                onChange: (v) => { setMacroFilter(v); setPage(1); },
                options: MACRO_PROFILES.map((m) => ({
                  value: m.key,
                  label: m.label,
                })),
              },
            ]}
            onClearAll={() => {
              setQuery("");
              setDistrictFilter("all");
              setBlockFilter("all");
              setSchoolFilter("all");
              setCohortFilter("all");
              setGradeFilter("all");
              setMacroFilter("all");
              setGroupFilter("all");
              setPage(1);
            }}
            filteredCount={filteredStudents.length}
            totalCount={students.length}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary/30 px-3 py-2 text-xs">
            <span>
              <strong>{filteredStudents.filter((s) => s.eligible).length}</strong> eligible in filtered cohort ·{" "}
              <strong>{selectedRefs.length}</strong> selected for assignment / reassignment
            </span>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={selectAllMatchingEligible}>
                Select all eligible in group ({filteredStudents.filter((s) => s.eligible).length})
              </Button>
              {selectedRefs.length > 0 && (
                <Button size="sm" variant="ghost" onClick={() => setSelectedRefs([])}>
                  Clear selection
                </Button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="w-9 py-2.5">
                    <input
                      type="checkbox"
                      aria-label="Select all eligible students on page"
                      checked={allEligibleOnPageSelected}
                      onChange={toggleSelectAllPage}
                    />
                  </th>
                  <th className="py-2.5">Student</th>
                  <th>District / Block / Institution</th>
                  <th>Class &amp; Profile (Reports)</th>
                  <th>Current Counsellor</th>
                  <th>Carried-Forward History</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((s) => (
                  <tr key={s.id} className="border-b last:border-0">
                    <td className="py-3">
                      {s.eligible ? (
                        <input
                          type="checkbox"
                          aria-label={`Select ${s.full_name}`}
                          checked={selectedRefs.includes(s.student_ref)}
                          onChange={() => toggleSelect(s.student_ref)}
                        />
                      ) : (
                        <span title="Requires M&E verification and completed 106Q assessment">
                          <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                        </span>
                      )}
                    </td>
                    <td className="py-3">
                      <p className="font-semibold">{s.full_name}</p>
                      <p className="font-mono text-[10.5px] text-primary">{s.student_ref}</p>
                    </td>
                    <td className="text-muted-foreground">
                      <p>{s.school}</p>
                      <p className="text-[11px]">{s.block} · {s.district}</p>
                    </td>
                    <td>
                      <p className="font-medium">{s.grade} · {s.mbti_type || "—"} {s.interest_cluster ? `· ${s.interest_cluster}` : ""}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {s.eligible ? (
                          <span className="text-emerald-700">{s.stuAssessments.length} report(s) ready</span>
                        ) : (
                          <span className="text-amber-700">Locked ({s.registration_status} / {s.assessment_status})</span>
                        )}
                      </p>
                    </td>
                    <td>
                      {s.counsellor_name ? (
                        <div>
                          <p className="font-medium text-foreground">{s.counsellor_name}</p>
                          {s.previous_counsellor_name && (
                            <p className="text-[10.5px] text-muted-foreground">Prior: {s.previous_counsellor_name}</p>
                          )}
                        </div>
                      ) : (
                        <Badge variant="outline">Unassigned</Badge>
                      )}
                    </td>
                    <td>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setDossierStudentRef(s.student_ref)}>
                        <History className="mr-1 h-3.5 w-3.5 text-primary" />
                        {s.stuAssessments.length} reports · {s.stuSessions.length + s.stuGroups.length} sessions
                      </Button>
                    </td>
                    <td className="text-right">
                      <Button
                        size="sm"
                        variant={s.counsellor_name ? "outline" : "default"}
                        disabled={!s.eligible}
                        onClick={() => assignStudentsToCounsellor([s.student_ref])}
                      >
                        <GraduationCap className="mr-1 h-3.5 w-3.5" />
                        {s.counsellor_name ? "Reassign" : "Assign"}
                      </Button>
                    </td>
                  </tr>
                ))}
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted-foreground">
                      No students match your profile filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <PaginationBar page={page} pageSize={pageSize} total={filteredStudents.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </div>
      </SectionCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard
          title="Recent assignments & coach reassignments"
          description="Click any student to inspect carried-forward 6-month assessments, reports, sessions & action plans"
        >
          <div className="space-y-2.5">
            {assignments.slice(0, 6).map((row: any) => (
              <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs">
                <div>
                  <p className="font-semibold">
                    {row.student_name} <span className="font-normal text-muted-foreground">({row.student_ref})</span>
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Current Coach: <strong className="text-foreground">{row.counsellor_name}</strong>
                    {row.previous_counsellor && row.previous_counsellor !== "Unassigned"
                      ? ` (Previously: ${row.previous_counsellor})`
                      : ""}
                    {" "}· Assigned {row.assigned_on}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setDossierStudentRef(row.student_ref)}>
                  <History className="mr-1 h-3.5 w-3.5" /> View carried-forward dossier
                </Button>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Assessment module & assignment settings"
          description="Control psychometric module availability, cohort auto-assignment, and retake policy."
        >
          <div className="space-y-3">
            {modules.map((mod: any) => (
              <div key={mod.id} className="space-y-3 rounded-xl border p-3.5 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 font-semibold">
                      <Sparkles className="h-3.5 w-3.5 text-primary" /> {mod.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {mod.code} · Cohort: {mod.cohort} · Assigned: {students.filter((s) => s.registration_status === "verified").length} verified
                    </p>
                  </div>
                  <Switch
                    aria-label={`Toggle ${mod.name}`}
                    checked={Boolean(mod.enabled)}
                    onCheckedChange={(val) => toggleModule(mod.id, { enabled: val }, `Availability ${val ? "enabled" : "disabled"}`)}
                  />
                </div>
                <div className="flex items-center justify-between border-t border-border/60 pt-2.5">
                  <span className="text-muted-foreground">Auto-assign upon M&amp;E verification</span>
                  <Switch
                    aria-label="Auto assign on M&E verification"
                    checked={mod.autoAssignVerified !== false}
                    onCheckedChange={(val) => toggleModule(mod.id, { autoAssignVerified: val }, `Auto-assign set to ${val}`)}
                  />
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between rounded-xl border p-3.5 text-xs">
              <div>
                <p className="font-semibold">Allow assessment retakes</p>
                <p className="text-[11px] text-muted-foreground">Permits verified students to retake the 106-question assessment</p>
              </div>
              <Switch
                aria-label="Allow assessment retakes"
                checked={settings.retakeAllowed !== false}
                onCheckedChange={toggleRetakeSetting}
              />
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Carried-Forward History & Reports Dossier Modal */}
      <Dialog open={!!dossierStudent} onOpenChange={(open) => !open && setDossierStudentRef(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Carried-forward student dossier — {dossierStudent?.full_name}</DialogTitle>
            <DialogDescription>
              {dossierStudent?.student_ref} · {dossierStudent?.school} · Current Coach: {dossierStudent?.counsellor_name || "Unassigned"}
              {dossierStudent?.previous_counsellor_name ? ` (Reassigned from ${dossierStudent.previous_counsellor_name})` : ""}
            </DialogDescription>
          </DialogHeader>
          {dossierStudent && (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-emerald-950">
                <p className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  100% History Continuity Across Counsellor Reassignment
                </p>
                <p className="mt-1 text-[11px]">
                  Every prior 106-question assessment report, 1-on-1 session summary, group session attendance, guidance action plan, and follow-up remains linked to{" "}
                  <strong>{dossierStudent.student_ref}</strong> and is immediately visible inside the new Counsellor&apos;s workspace.
                </p>
              </div>

              {dossierAssignment?.transfer_log?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-semibold uppercase tracking-wider text-muted-foreground">Counsellor transfer log</p>
                  <div className="space-y-1">
                    {dossierAssignment.transfer_log.map((t: any, i: number) => (
                      <div key={i} className="rounded-lg border px-3 py-2">
                        <strong>{t.from}</strong> → <strong>{t.to}</strong> on {t.on} ({t.carried_reports} assessment report(s), {t.carried_sessions} session(s), {t.carried_plans} guidance plan(s) carried forward)
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="font-semibold uppercase tracking-wider text-muted-foreground">
                  Assessment reports carried forward ({dossierStudent.stuAssessments.length})
                </p>
                {dossierStudent.stuAssessments.length === 0 ? (
                  <p className="text-muted-foreground">No assessment reports yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {dossierStudent.stuAssessments.map((asm: any, idx: number) => (
                      <div key={asm.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5">
                        <div>
                          <p className="font-semibold">
                            Attempt #{asm.attempt_number || idx + 1} · {asm.mbti_type} ({asm.interest_primary} / {asm.interest_secondary})
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Code: {asm.test_code || "AVN-CORE"} · Completed {formatDate(asm.completed_on || asm.taken_date, "d MMM yyyy")}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <select
                            aria-label="Report PDF language"
                            className="h-8 rounded-md border bg-background px-1.5 text-[11px]"
                            value={dossierPdfLang}
                            onChange={(e) => setDossierPdfLang(normalizeReportLang(e.target.value))}
                          >
                            {REPORT_PDF_LANGUAGES.map((lang) => (
                              <option key={lang.code} value={lang.code}>
                                {lang.label}
                              </option>
                            ))}
                          </select>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              downloadStudentAssessmentPdf(dossierStudent, asm, dossierStudent.stuGuidance[0], {
                                lang: dossierPdfLang,
                              })
                            }
                          >
                            <Download className="mr-1 h-3.5 w-3.5" /> PDF Report
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <p className="font-semibold uppercase tracking-wider text-muted-foreground">
                  1-on-1 &amp; group counselling history ({dossierStudent.stuSessions.length + dossierStudent.stuGroups.length})
                </p>
                {dossierStudent.stuSessions.length === 0 && dossierStudent.stuGroups.length === 0 ? (
                  <p className="text-muted-foreground">No prior sessions recorded.</p>
                ) : (
                  <div className="space-y-1.5">
                    {dossierStudent.stuSessions.map((ses: any) => (
                      <div key={ses.id} className="rounded-lg border p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">1-on-1 · {ses.focus}</span>
                          <Badge variant="outline">{ses.status}</Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {formatDate(ses.scheduled_for, "d MMM yyyy")} · Coach: {ses.previous_counsellor_name ? `${ses.previous_counsellor_name} -> ${ses.counsellor_name}` : ses.counsellor_name}
                        </p>
                        {ses.permitted_summary && <p className="mt-1">{ses.permitted_summary}</p>}
                      </div>
                    ))}
                    {dossierStudent.stuGroups.map((grp: any) => (
                      <div key={grp.id} className="rounded-lg border p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">Group ({grp.group_ref}) · {grp.name}</span>
                          <Badge variant="secondary">{grp.status}</Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {grp.scheduled_date} · Conducted by {grp.counsellor_name}
                        </p>
                        {grp.common_discussion && <p className="mt-1">{grp.common_discussion}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <p className="font-semibold uppercase tracking-wider text-muted-foreground">
                  Guidance plans &amp; follow-ups ({dossierStudent.stuGuidance.length} plans · {dossierStudent.stuFollowUps.length} follow-ups)
                </p>
                {dossierStudent.stuGuidance.map((gr: any) => (
                  <div key={gr.id} className="rounded-lg border p-2.5">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <FileText className="h-3.5 w-3.5 text-primary" /> {gr.kind === "stream_exploration" ? "Stream Exploration" : "Career Pathway Plan"} · Status: {gr.status}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Prepared on {gr.prepared_on || "—"} by {gr.original_counsellor_name || gr.counsellor_name}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={counModal} onOpenChange={setCounModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create counsellor account</DialogTitle>
            <DialogDescription>Provision a new Career Coach directly linked to Student group assignments.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateCounsellor} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="coun-name">Full name</Label>
              <Input id="coun-name" required value={newCoun.full_name} onChange={(e) => setNewCoun({ ...newCoun, full_name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="coun-email">Email</Label>
              <Input id="coun-email" type="email" required value={newCoun.email} onChange={(e) => setNewCoun({ ...newCoun, email: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="coun-qual">Qualification</Label>
              <Input id="coun-qual" required value={newCoun.qualification} onChange={(e) => setNewCoun({ ...newCoun, qualification: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="coun-scope">Career cell / district scope</Label>
              <Input id="coun-scope" value={newCoun.career_cell} onChange={(e) => setNewCoun({ ...newCoun, career_cell: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="coun-lang">Languages spoken</Label>
              <Input id="coun-lang" value={newCoun.languages} onChange={(e) => setNewCoun({ ...newCoun, languages: e.target.value })} />
            </div>
            <DialogFooter>
              <Button type="submit">Create counsellor</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
