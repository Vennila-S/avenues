"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Crown,
  Database,
  FileClock,
  FileText,
  FolderOpen,
  GraduationCap,
  Lock,
  Settings2,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { SectionCard } from "@/components/common/SectionCard";
import { InsetTile } from "@/components/common/InsetNavCard";
import { FilterBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { MACRO_PROFILES, effectiveMacroOf } from "@/lib/macroProfiling";

export default function SuperAdminDashboardView() {
  const { sa, students, assessments, retakeRequests, requests, sessions, groups, followUps, corrections } = useSuperAdmin();
  const [query, setQuery] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [blockFilter, setBlockFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState("all");
  const [ageGroupFilter, setAgeGroupFilter] = useState("all");
  const [macroFilter, setMacroFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const districts = [...new Set(students.map((s) => s.district).filter(Boolean))].sort();
  const blocks = [...new Set(students.map((s) => s.block).filter(Boolean))].sort();
  const schools = [...new Set(students.map((s) => s.school).filter(Boolean))].sort();
  const categories = [...new Set(students.map((s) => s.institution_category).filter(Boolean))].sort();
  const grades = [...new Set(students.map((s) => s.grade).filter(Boolean))].sort();

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      const regD = String(s.registered_on || "").slice(0, 10);
      const yr = Number(String(s.date_of_birth || "").slice(0, 4));
      const age = Number.isFinite(yr) && yr > 1980 ? 2026 - yr : 0;
      const ageGrp = !age ? "unknown" : age <= 15 ? "13_15" : age <= 18 ? "16_18" : "19_plus";
      const qOk = !q || `${s.full_name} ${s.student_ref} ${s.school} ${s.district} ${s.block}`.toLowerCase().includes(q);
      const dOk = districtFilter === "all" || s.district === districtFilter;
      const bOk = blockFilter === "all" || s.block === blockFilter;
      const scOk = schoolFilter === "all" || s.school === schoolFilter;
      const cOk = categoryFilter === "all" || s.institution_category === categoryFilter;
      const gOk = gradeFilter === "all" || s.grade === gradeFilter;
      const genOk = genderFilter === "all" || s.gender === genderFilter;
      const aOk = ageGroupFilter === "all" || ageGrp === ageGroupFilter;
      const macro = effectiveMacroOf(s);
      const pOk = macroFilter === "all" || macro?.key === macroFilter;
      const fOk = !dateFrom || regD >= dateFrom;
      const tOk = !dateTo || regD <= dateTo;
      return qOk && dOk && bOk && scOk && cOk && gOk && genOk && aOk && pOk && fOk && tOk;
    });
  }, [students, query, districtFilter, blockFilter, schoolFilter, categoryFilter, gradeFilter, genderFilter, ageGroupFilter, macroFilter, dateFrom, dateTo]);

  const filteredRefs = useMemo(() => new Set(filteredStudents.map((s) => s.student_ref)), [filteredStudents]);

  const accounts = sa.accounts || [];
  const activeAccounts = accounts.filter((a: any) => a.active).length;
  const regBase = filteredStudents.length;
  const progBase = filteredStudents.filter((s) => s.registration_status === "verified").length;
  const pendingVer = filteredStudents.filter((s) => ["submitted", "pending_verification", "resubmitted"].includes(s.registration_status)).length;

  const assessedStudents = filteredStudents.filter((s) => ["completed", "reviewed"].includes(s.assessment_status));
  const completedAssessments = assessedStudents.length;
  const pendingAssessments = Math.max(0, progBase - completedAssessments);
  const filteredRetakes = retakeRequests.filter((r: any) => filteredRefs.has(r.student_ref));
  const assignedCounsellorCount = filteredStudents.filter((s) => Boolean(s.counsellor_email)).length;
  const awaitingCoachCount = Math.max(0, completedAssessments - assignedCounsellorCount);

  const filteredRequestsCount = requests.filter((r: any) => !r.student_ref || filteredRefs.has(r.student_ref)).length;
  const filteredGroupsCount = groups.filter((g: any) => !Array.isArray(g.member_refs) || g.member_refs.some((ref: string) => filteredRefs.has(ref))).length;
  const filteredOpenFollowUps = followUps.filter((f: any) => f.status !== "closed" && (!f.student_ref || filteredRefs.has(f.student_ref))).length;

  const totalSessionsCompleted =
    sessions.filter((s) => s.status === "completed" && (!s.student_ref || filteredRefs.has(s.student_ref))).length +
    groups.filter((g) => g.status === "completed" && (!Array.isArray(g.member_refs) || g.member_refs.some((ref: string) => filteredRefs.has(ref)))).length;

  const pendingApprovals = (sa.sensitiveApprovals || []).filter((a: any) => a.status === "pending");
  const auditTrail = sa.auditTrail || [];

  const profileChartData = useMemo(() => {
    const map: Record<string, { profile: string; count: number }> = {};
    assessedStudents.forEach((s) => {
      const macro = effectiveMacroOf(s);
      const k = macro ? `${macro.shortLabel} — ${macro.label}` : "Unassigned";
      if (!map[k]) map[k] = { profile: k, count: 0 };
      map[k].count += 1;
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [assessedStudents]);

  const trendChartData = useMemo(() => {
    const months: Record<string, { month: string; regBase: number; progBase: number; assessed: number }> = {};
    filteredStudents.forEach((s) => {
      const regM = String(s.registered_on || "").slice(0, 7) || "2026-03";
      if (!months[regM]) months[regM] = { month: regM, regBase: 0, progBase: 0, assessed: 0 };
      months[regM].regBase += 1;
      if (s.registration_status === "verified") {
        const verM = String(s.verified_on || regM).slice(0, 7);
        if (!months[verM]) months[verM] = { month: verM, regBase: 0, progBase: 0, assessed: 0 };
        months[verM].progBase += 1;
      }
    });
    assessments
      .filter((a) => filteredRefs.has(a.student_ref))
      .forEach((a) => {
        const compM = String(a.completed_on || a.taken_date || "").slice(0, 7) || "2026-03";
        if (!months[compM]) months[compM] = { month: compM, regBase: 0, progBase: 0, assessed: 0 };
        months[compM].assessed += 1;
      });
    return Object.values(months).sort((a, b) => a.month.localeCompare(b.month));
  }, [filteredStudents, assessments, filteredRefs]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin workspace · Highest platform authority"
        title="Platform governance & executive analytics"
        description="Executive oversight across Registration Base, Programme Base, Macro Profiling, Retake Activity, Counselling Assignment, User Accounts & Audit Trails."
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/super-admin/audit">
                <FileText className="mr-1.5 h-4 w-4" /> Impact reports &amp; annexures
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/super-admin/ops/students">
                <Users className="mr-1.5 h-4 w-4" /> Admin student records
              </Link>
            </Button>
            <Button asChild>
              <Link to="/super-admin/accounts">
                <Crown className="mr-1.5 h-4 w-4" /> Manage accounts
              </Link>
            </Button>
          </>
        }
      />

      {/* Executive Analytics FilterBar */}
      <FilterBar
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Filter analytics by student, ref or institution…"
        selects={[
          { key: "district", label: "District", value: districtFilter, onChange: setDistrictFilter, options: districts.map((d) => ({ value: d, label: d })) },
          { key: "block", label: "Block", value: blockFilter, onChange: setBlockFilter, options: blocks.map((b) => ({ value: b, label: b })) },
          { key: "school", label: "Institution", value: schoolFilter, onChange: setSchoolFilter, options: schools.map((s) => ({ value: s, label: s })) },
          { key: "category", label: "Inst. Category", value: categoryFilter, onChange: setCategoryFilter, options: categories.map((c) => ({ value: c, label: c.replaceAll("_", " ") })) },
          { key: "grade", label: "Class", value: gradeFilter, onChange: setGradeFilter, options: grades.map((g) => ({ value: g, label: g })) },
          { key: "gender", label: "Gender", value: genderFilter, onChange: setGenderFilter, options: [{ value: "female", label: "Female" }, { value: "male", label: "Male" }, { value: "other", label: "Other" }] },
          { key: "age", label: "Age Group", value: ageGroupFilter, onChange: setAgeGroupFilter, options: [{ value: "13_15", label: "13–15 years" }, { value: "16_18", label: "16–18 years" }, { value: "19_plus", label: "19+ years" }] },
          {
            key: "macro",
            label: "Macro profile",
            value: macroFilter,
            onChange: setMacroFilter,
            options: MACRO_PROFILES.map((m) => ({
              value: m.key,
              label: `${m.shortLabel} — ${m.label}`,
            })),
          },
        ]}
        dateRange={{ from: dateFrom, to: dateTo, onFromChange: setDateFrom, onToChange: setDateTo, label: "Period:" }}
        onClearAll={() => {
          setQuery("");
          setDistrictFilter("all");
          setBlockFilter("all");
          setSchoolFilter("all");
          setCategoryFilter("all");
          setGradeFilter("all");
          setGenderFilter("all");
          setAgeGroupFilter("all");
          setMacroFilter("all");
          setDateFrom("");
          setDateTo("");
        }}
        filteredCount={filteredStudents.length}
        totalCount={students.length}
      />

      {/* Top Executive KPIs (NO Readiness Score) */}
      <div className="avenues-grid-kpi">
        <StatCard to="/super-admin/ops/students" tone="positive" label="Registration / Prog. Base" value={`${regBase} / ${progBase}`} hint={`${pendingVer} pending verification`} icon={CheckCircle2} />
        <StatCard to="/super-admin/ops/records" tone="info" label="Assessments done / pending" value={`${completedAssessments} / ${pendingAssessments}`} hint={`${filteredRetakes.length} retake request(s)`} icon={GraduationCap} />
        <StatCard to="/super-admin/assignments" tone={awaitingCoachCount > 0 ? "caution" : "violet"} label="Counsellor assignment" value={`${assignedCounsellorCount} assigned`} hint={`${awaitingCoachCount} assessed awaiting assignment`} icon={Sparkles} />
        <StatCard to="/super-admin/audit" tone="ember" label="Active accounts & audit" value={`${activeAccounts} / ${accounts.length}`} hint={`${auditTrail.length} audit events · ${pendingApprovals.length} pending approvals`} icon={Activity} />
      </div>

      {/* Executive Visualizations */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Students by macro profile" description="Assessed Programme Base breakdown across the five macro profiles">
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profileChartData} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e7e1d7" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="profile" width={175} tick={{ fontSize: 11 }} interval={0} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#E57A1F" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Registration, verification & assessment trend" description="Uses actual registration, verification & completion dates">
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendChartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e1d7" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="regBase" name="Registration Base" stroke="#8C7B6B" strokeWidth={2} />
                <Line type="monotone" dataKey="progBase" name="Programme Base" stroke="#10B981" strokeWidth={2} />
                <Line type="monotone" dataKey="assessed" name="Assessments Done" stroke="#E57A1F" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* Platform Assessment, Counselling & Infrastructure Cards (NO Readiness Score) */}
      <div className="avenues-grid-3">
        <SectionCard title="Assessment & retake breakdown" description="106-question test & M&E retake workflow">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <InsetTile tone="positive" label="Completed" value={completedAssessments} />
            <InsetTile tone="caution" label="Pending" value={pendingAssessments} />
            <InsetTile
              tone="amber"
              label="Retake pending"
              value={filteredRetakes.filter((r: any) => r.status === "pending_approval").length}
            />
            <InsetTile
              tone="info"
              label="Enabled modules"
              value={(sa.assessmentModules || []).filter((m: any) => m.enabled).length}
            />
          </div>
        </SectionCard>

        <SectionCard title="Counselling activity" description="1-on-1, group sessions & follow-ups">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <InsetTile tone="ember" label="1-on-1 requests" value={filteredRequestsCount} />
            <InsetTile tone="violet" label="Group cohorts" value={filteredGroupsCount} />
            <InsetTile tone="positive" label="Sessions completed" value={totalSessionsCompleted} />
            <InsetTile
              tone={filteredOpenFollowUps > 0 ? "caution" : "neutral"}
              label="Open follow-ups"
              value={filteredOpenFollowUps}
            />
          </div>
        </SectionCard>

        <SectionCard title="Master & governance health" description="Configured infrastructure & approvals">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <InsetTile tone="info" label="Institutions" value={sa.masterData?.institutions?.length || 0} />
            <InsetTile
              tone="violet"
              label="Districts / Blocks"
              value={`${sa.masterData?.districts?.length || 0} / ${sa.masterData?.blocks?.length || 0}`}
            />
            <InsetTile
              tone={pendingApprovals.length > 0 ? "caution" : "neutral"}
              label="Pending approvals"
              value={pendingApprovals.length}
            />
            <InsetTile tone="ember" label="Active year" value={sa.programmeSettings?.activeAcademicYear || "2026–27"} />
          </div>
        </SectionCard>
      </div>

      {/* Role Hierarchy Banner */}
      <SectionCard
        title="Role hierarchy: Super Admin vs regular Admin"
        description="Super Admin includes every Admin capability plus exclusive governance controls that regular Admins are blocked from accessing."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="avenues-inset-card border-orange-300/80 bg-gradient-to-br from-orange-50 via-card to-card p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              <ShieldCheck className="h-4 w-4" /> Inherited Admin operations (Available here)
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Perform day-to-day student data management, corrections, bulk uploads and operational reporting right inside your Super Admin sidebar.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline"><Link to="/super-admin/ops/students"><Users className="mr-1 h-3.5 w-3.5" /> Student records</Link></Button>
              <Button asChild size="sm" variant="outline"><Link to="/super-admin/ops/uploads"><UploadCloud className="mr-1 h-3.5 w-3.5" /> Bulk uploads</Link></Button>
              <Button asChild size="sm" variant="outline"><Link to="/super-admin/ops/registration"><ClipboardCheck className="mr-1 h-3.5 w-3.5" /> Verification progress</Link></Button>
              <Button asChild size="sm" variant="outline"><Link to="/super-admin/ops/records"><FolderOpen className="mr-1 h-3.5 w-3.5" /> Permitted records</Link></Button>
              <Button asChild size="sm" variant="outline"><Link to="/super-admin/ops/reports"><FileText className="mr-1 h-3.5 w-3.5" /> Reports</Link></Button>
            </div>
          </div>

          <div className="avenues-inset-card p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground">
              <Lock className="h-4 w-4 text-primary" /> Exclusive Super Admin controls (Restricted for Admin)
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Regular Admin accounts are blocked from these governance screens (`AdminRestrictedPage` / Super Admin guard):
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline"><Link to="/super-admin/accounts">Accounts &amp; roles</Link></Button>
              <Button asChild size="sm" variant="outline"><Link to="/super-admin/permissions">RBAC matrix</Link></Button>
              <Button asChild size="sm" variant="outline"><Link to="/super-admin/assignments">Counsellor &amp; module controls</Link></Button>
              <Button asChild size="sm" variant="outline"><Link to="/super-admin/master">Master data</Link></Button>
              <Button asChild size="sm" variant="outline"><Link to="/super-admin/settings"><Settings2 className="mr-1 h-3.5 w-3.5" /> Settings &amp; approvals</Link></Button>
            </div>
          </div>
        </div>
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="Pending sensitive approvals & quality flags"
          description="Control sensitive data changes and role-scope requests"
          action={<Link to="/super-admin/settings" className="text-xs font-medium text-primary hover:underline">Review approvals →</Link>}
        >
          <div className="space-y-2.5 text-xs">
            {pendingApprovals.length === 0 ? (
              <p className="py-3 text-muted-foreground">No pending sensitive approvals.</p>
            ) : (
              pendingApprovals.map((item: any) => (
                <div key={item.id} className="avenues-inset-card p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{item.type} · {item.student_name}</span>
                    <Badge variant="secondary">Pending approval</Badge>
                  </div>
                  <p className="mt-1 text-muted-foreground">{item.detail}</p>
                  <p className="mt-1 text-[10.5px] text-muted-foreground">Requested by {item.requested_by} · {item.requested_at}</p>
                </div>
              ))
            )}
            <p className="pt-1 text-[11px] text-muted-foreground">
              {corrections.length} Admin/M&amp;E data correction(s) recorded across student profiles.
            </p>
          </div>
        </SectionCard>

        <SectionCard
          title="Recent platform audit trail"
          description="Who made changes, what changed and when"
          action={<Link to="/super-admin/audit" className="text-xs font-medium text-primary hover:underline">Full audit log →</Link>}
        >
          <ul className="divide-y text-xs">
            {auditTrail.slice(0, 5).map((entry: any) => (
              <li key={entry.id} className="py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{entry.action}</span>
                  <Badge variant="outline">{entry.role}</Badge>
                </div>
                <p className="mt-0.5 text-muted-foreground">{entry.target} · {entry.detail}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-muted-foreground">
                  <FileClock className="h-3 w-3" /> {entry.actor} · {formatDateTime(entry.timestamp)}
                </p>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
