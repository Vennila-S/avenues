"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { ArrowRight, CheckCircle2, ClipboardCheck, Database, FileClock, FileUp, Percent, RefreshCw, ShieldAlert, Sparkles, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { SectionCard } from "@/components/common/SectionCard";
import { InsetNavCard } from "@/components/common/InsetNavCard";
import { FilterBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export default function MeOverviewView() {
  const { students, retakeRequests, meAudit } = useMe();
  const [query, setQuery] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [blockFilter, setBlockFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState("all");
  const [ageGroupFilter, setAgeGroupFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const districts = [...new Set(students.map((s) => s.district).filter(Boolean))].sort();
  const blocks = [...new Set(students.map((s) => s.block).filter(Boolean))].sort();
  const schools = [...new Set(students.map((s) => s.school).filter(Boolean))].sort();
  const categories = [...new Set(students.map((s) => s.institution_category).filter(Boolean))].sort();
  const grades = [...new Set(students.map((s) => s.grade).filter(Boolean))].sort();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      const targetDate = String(statusFilter === "verified" ? s.verified_on || s.registered_on : s.registered_on || "").slice(0, 10);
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
      const stOk = statusFilter === "all" || s.registration_status === statusFilter;
      const fOk = !dateFrom || targetDate >= dateFrom;
      const tOk = !dateTo || targetDate <= dateTo;
      return qOk && dOk && bOk && scOk && cOk && gOk && genOk && aOk && stOk && fOk && tOk;
    });
  }, [students, query, districtFilter, blockFilter, schoolFilter, categoryFilter, gradeFilter, genderFilter, ageGroupFilter, statusFilter, dateFrom, dateTo]);

  const regBase = filtered.length;
  const progBase = filtered.filter((s) => s.registration_status === "verified").length;
  const pendingCount = filtered.filter((s) => ["submitted", "pending_verification"].includes(s.registration_status)).length;
  const returnedCount = filtered.filter((s) => s.registration_status === "returned").length;
  const resubmittedCount = filtered.filter((s) => s.registration_status === "resubmitted").length;
  const exceptionsCount = filtered.filter((s) => s.registration_status === "exception" || s.registration_status === "rejected").length;
  const verificationRate = regBase ? Math.round((progBase / regBase) * 100) : 0;

  const filteredRefs = new Set(filtered.map((s) => s.student_ref));
  const retakePending = retakeRequests.filter((r) => r.status === "pending_approval" && filteredRefs.has(r.student_ref)).length;
  const retakeApproved = retakeRequests.filter((r) => r.status === "approved" && filteredRefs.has(r.student_ref)).length;

  const institutionMap = filtered.reduce((acc: Record<string, { name: string; registrationBase: number; programmeBase: number }>, s) => {
    const label = String(s.school || "Other").split(",")[0].slice(0, 22);
    if (!acc[label]) acc[label] = { name: label, registrationBase: 0, programmeBase: 0 };
    acc[label].registrationBase += 1;
    if (s.registration_status === "verified") acc[label].programmeBase += 1;
    return acc;
  }, {});
  const chartData = Object.values(institutionMap);

  const trendData = useMemo(() => {
    const byDate: Record<string, { date: string; registered: number; verified: number }> = {};
    filtered.forEach((s) => {
      const regD = String(s.registered_on || "").slice(0, 7) || "2026-03";
      if (!byDate[regD]) byDate[regD] = { date: regD, registered: 0, verified: 0 };
      byDate[regD].registered += 1;
      if (s.registration_status === "verified") {
        const verD = String(s.verified_on || regD).slice(0, 7);
        if (!byDate[verD]) byDate[verD] = { date: verD, registered: 0, verified: 0 };
        byDate[verD].verified += 1;
      }
    });
    return Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));
  }, [filtered]);

  const districtStats = Object.entries(
    filtered.reduce((acc: Record<string, { reg: number; prog: number }>, s) => {
      const k = s.district || "Unspecified";
      if (!acc[k]) acc[k] = { reg: 0, prog: 0 };
      acc[k].reg += 1;
      if (s.registration_status === "verified") acc[k].prog += 1;
      return acc;
    }, {}),
  );

  const classStats = Object.entries(
    filtered.reduce((acc: Record<string, { reg: number; prog: number }>, s) => {
      const k = s.grade || "Unspecified";
      if (!acc[k]) acc[k] = { reg: 0, prog: 0 };
      acc[k].reg += 1;
      if (s.registration_status === "verified") acc[k].prog += 1;
      return acc;
    }, {}),
  ).sort((a, b) => a[0].localeCompare(b[0]));

  const awaitingReview = filtered
    .filter((s) => ["submitted", "pending_verification", "resubmitted"].includes(s.registration_status))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="M&E dashboard · Registration, verification & retakes"
        title="Monitoring & evaluation overview"
        description="Track submitted registrations (Registration Base) separately from M&E-verified students (Programme Base), review resubmissions, manage ID proofs and approve assessment retakes."
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/me/retakes">
                <Sparkles className="mr-1.5 h-4 w-4" /> Retakes ({retakePending})
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/me/bulk-registration">
                <FileUp className="mr-1.5 h-4 w-4" /> Bulk register students
              </Link>
            </Button>
            <Button asChild>
              <Link to="/me/queue">
                <ClipboardCheck className="mr-1.5 h-4 w-4" /> Verification queue
              </Link>
            </Button>
          </>
        }
      />

      {/* Interactive Dashboard FilterBar */}
      <FilterBar
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Filter dashboard by student, ref or institution…"
        selects={[
          { key: "district", label: "District", value: districtFilter, onChange: setDistrictFilter, options: districts.map((d) => ({ value: d, label: d })) },
          { key: "block", label: "Block", value: blockFilter, onChange: setBlockFilter, options: blocks.map((b) => ({ value: b, label: b })) },
          { key: "school", label: "Institution", value: schoolFilter, onChange: setSchoolFilter, options: schools.map((s) => ({ value: s, label: s })) },
          { key: "category", label: "Inst. Category", value: categoryFilter, onChange: setCategoryFilter, options: categories.map((c) => ({ value: c, label: c.replaceAll("_", " ") })) },
          { key: "grade", label: "Class", value: gradeFilter, onChange: setGradeFilter, options: grades.map((g) => ({ value: g, label: g })) },
          {
            key: "gender",
            label: "Gender",
            value: genderFilter,
            onChange: setGenderFilter,
            options: [{ value: "female", label: "Female" }, { value: "male", label: "Male" }, { value: "other", label: "Other" }],
          },
          {
            key: "age",
            label: "Age Group",
            value: ageGroupFilter,
            onChange: setAgeGroupFilter,
            options: [{ value: "13_15", label: "13–15 years" }, { value: "16_18", label: "16–18 years" }, { value: "19_plus", label: "19+ years" }],
          },
          {
            key: "status",
            label: "Status",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: "submitted", label: "Pending" },
              { value: "pending_verification", label: "Under review" },
              { value: "resubmitted", label: "Resubmitted" },
              { value: "verified", label: "Verified" },
              { value: "returned", label: "Returned" },
              { value: "rejected", label: "Rejected" },
            ],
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
          setStatusFilter("all");
          setDateFrom("");
          setDateTo("");
        }}
        filteredCount={filtered.length}
        totalCount={students.length}
      />

      {/* 8 M&E KPIs distinguishing Registration Base, Programme Base, Verification Rate, Resubmissions & Retakes */}
      <div className="avenues-grid-kpi">
        <StatCard to="/me/queue" tone="info" label="Registration Base" value={regBase} hint="All submitted registrations (incl. pending & returned)" icon={Users} />
        <StatCard to="/me/queue?status=verified" tone="positive" label="Programme Base" value={progBase} hint="Verified by M&E with ID document" icon={CheckCircle2} />
        <StatCard to="/me/coverage" tone="violet" label="Verification rate" value={`${verificationRate}%`} hint={`${progBase} of ${regBase} verified`} icon={Percent} />
        <StatCard to="/me/queue?status=submitted" tone="caution" label="Pending verification" value={pendingCount} hint={`${resubmittedCount} resubmitted awaiting re-check`} icon={ClipboardCheck} />
        <StatCard to="/me/queue?status=returned" tone="amber" label="Awaiting resubmission" value={returnedCount} hint="Returned to students for correction" icon={RefreshCw} />
        <StatCard to="/me/queue?status=resubmitted" tone="sky" label="Resubmitted by students" value={resubmittedCount} hint="Ready for second M&E review" icon={FileUp} />
        <StatCard to="/me/retakes" tone="ember" label="Retake requests pending" value={retakePending} hint={`${retakeApproved} approved retake(s)`} icon={Sparkles} />
        <StatCard to="/me/queue?status=exception" tone="critical" label="Exceptions & rejected" value={exceptionsCount} hint="Duplicate or final rejected records" icon={ShieldAlert} />
      </div>

      {/* Charts: Institution Comparison + Monthly Trend */}
      <div className="avenues-grid-2">
        <SectionCard
          title="Registration Base vs Programme Base by institution"
          description="Updates dynamically with dashboard filters"
          action={<Link to="/me/coverage" className="text-xs font-medium text-primary hover:underline">Export coverage →</Link>}
        >
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e1d7" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="registrationBase" name="Registration Base" fill="#C9B9A6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="programmeBase" name="Programme Base (Verified)" fill="#E57A1F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Registration vs verification monthly trend"
          description="Uses registered_on vs verified_on dates"
          action={<Link to="/me/coverage" className="text-xs font-medium text-primary hover:underline">Open reports →</Link>}
        >
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e1d7" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="registered" name="Registered (Reg. Base)" stroke="#8C7B6B" strokeWidth={2} />
                <Line type="monotone" dataKey="verified" name="Verified (Prog. Base)" stroke="#E57A1F" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* District-wise & Class-wise Statistics */}
      <div className="avenues-grid-2">
        <SectionCard
          title="District-wise participation"
          description="District breakdown"
          action={<Link to="/me/coverage" className="text-xs font-medium text-primary hover:underline">Coverage →</Link>}
        >
          <div className="space-y-2.5 text-xs">
            {districtStats.map(([name, val]) => {
              const rate = val.reg ? Math.round((val.prog / val.reg) * 100) : 0;
              return (
                <Link key={name} to="/me/queue" search={{ district: name }} className="avenues-inset-card block p-3 transition hover:shadow-[var(--surface-shadow)]">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-semibold">{name}</span>
                    <span className="text-muted-foreground">Reg: <strong className="text-foreground">{val.reg}</strong> · Prog: <strong className="text-emerald-700">{val.prog}</strong> ({rate}%)</span>
                  </div>
                  <Progress value={rate} className="h-1.5" />
                </Link>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard
          title="Class-wise coverage"
          description={`${Object.keys(institutionMap).length} institutions across ${classStats.length} classes`}
          action={<Link to="/me/coverage" className="text-xs font-medium text-primary hover:underline">Coverage →</Link>}
        >
          <div className="grid gap-2 sm:grid-cols-2 text-xs">
            {classStats.map(([cls, val]) => (
              <Link key={cls} to="/me/queue" search={{ grade: cls }} className="avenues-inset-card flex items-center justify-between p-3 transition hover:shadow-[var(--surface-shadow)]">
                <span className="font-semibold">{cls}</span>
                <span className="text-muted-foreground"><strong className="text-foreground">{val.reg}</strong> reg · <strong className="text-emerald-700">{val.prog}</strong> ver</span>
              </Link>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Pending queue preview & Recent M&E activity */}
      <div className="avenues-grid-2">
        <SectionCard
          title="Next records awaiting verification"
          description="Open any record to upload/preview ID proof and verify into Programme Base"
          action={<Link to="/me/queue" className="text-xs font-medium text-primary hover:underline">Manage all →</Link>}
        >
          {awaitingReview.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">No pending or resubmitted records match the active filters.</p>
          ) : (
            <div className="space-y-2.5">
              {awaitingReview.map((s) => (
                <div key={s.id} className="avenues-inset-card flex items-center justify-between gap-3 p-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{s.full_name} <span className="font-normal text-muted-foreground">· {s.student_ref}</span></p>
                    <p className="truncate text-[11px] text-muted-foreground">{s.school} · {s.grade}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={s.registration_status === "resubmitted" ? "default" : "secondary"}>
                      {s.registration_status.replaceAll("_", " ")}
                    </Badge>
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/me/queue/${encodeURIComponent(s.student_ref)}`}>
                        Review <ArrowRight className="ml-1 h-3 w-3" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Recent M&E verification activity"
          description="Latest ID uploads, verifications, edits & retake decisions"
          action={<Link to="/me/activity" className="text-xs font-medium text-primary hover:underline">Full history →</Link>}
        >
          {meAudit.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">No M&amp;E decisions recorded yet.</p>
          ) : (
            <ul className="divide-y text-xs">
              {meAudit.slice(0, 5).map((item) => (
                <li key={item.id} className="py-2.5">
                  <p className="font-semibold">{item.action} · {item.student_name} <span className="font-normal text-muted-foreground">({item.student_ref})</span></p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{item.detail} · Doc: {item.document}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <div className="avenues-grid-nav">
        {[
          { to: "/me/queue", title: "Registration queue", desc: "Register on behalf, upload ID one-by-one, edit & verify", icon: ClipboardCheck },
          { to: "/me/bulk-registration", title: "Bulk student registration", desc: "Upload CSV/Excel rosters into Registration Base (docs added later)", icon: Users },
          { to: "/me/retakes", title: "Retake approvals", desc: "Review & approve student assessment retake requests", icon: Sparkles },
          { to: "/me/coverage", title: "Coverage & reports", desc: "PDF, Excel & CSV reports", icon: Database },
          { to: "/me/activity", title: "Review history", desc: "Audit trail of M&E verification actions", icon: FileClock },
          { to: "/me/assessments", title: "Student Assessment", desc: "Paper / student submit for Programme Base students", icon: Sparkles },
        ].map((card, index) => (
          <InsetNavCard
            key={card.to}
            to={card.to}
            title={card.title}
            description={card.desc}
            icon={card.icon}
            index={index}
            className="p-4"
          />
        ))}
      </div>
    </div>
  );
}
