"use client";

import { Link } from "@/lib/router";
import { ArrowRight, CheckCircle2, ClipboardCheck, Database, FileClock, FileUp, ShieldAlert, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export default function MeOverviewView() {
  const { students, counts, meAudit } = useMe();

  const verificationRate = counts.registrationBase
    ? Math.round((counts.programmeBase / counts.registrationBase) * 100)
    : 0;

  const institutionMap = students.reduce((acc: Record<string, { name: string; registrationBase: number; programmeBase: number }>, s) => {
    const label = String(s.school || "Other").split(",")[0].slice(0, 22);
    if (!acc[label]) acc[label] = { name: label, registrationBase: 0, programmeBase: 0 };
    acc[label].registrationBase += 1;
    if (s.registration_status === "verified") acc[label].programmeBase += 1;
    return acc;
  }, {});
  const chartData = Object.values(institutionMap);

  const districtStats = Object.entries(
    students.reduce((acc: Record<string, { reg: number; prog: number }>, s) => {
      const k = s.district || "Unspecified";
      if (!acc[k]) acc[k] = { reg: 0, prog: 0 };
      acc[k].reg += 1;
      if (s.registration_status === "verified") acc[k].prog += 1;
      return acc;
    }, {}),
  );

  const classStats = Object.entries(
    students.reduce((acc: Record<string, { reg: number; prog: number }>, s) => {
      const k = s.grade || "Unspecified";
      if (!acc[k]) acc[k] = { reg: 0, prog: 0 };
      acc[k].reg += 1;
      if (s.registration_status === "verified") acc[k].prog += 1;
      return acc;
    }, {}),
  ).sort((a, b) => a[0].localeCompare(b[0]));

  const awaitingReview = students.filter((s) => ["submitted", "pending_verification"].includes(s.registration_status)).slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="M&E dashboard · Registration & verification"
        title="Monitoring & evaluation overview"
        description="Track all submitted registrations (Registration Base) separately from M&E-verified students (Programme Base), upload student ID proofs and resolve discrepancies."
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/me/uploads">
                <FileUp className="mr-1.5 h-4 w-4" /> Bulk CSV & duplicates
              </Link>
            </Button>
            <Button asChild>
              <Link to="/me/queue">
                <ClipboardCheck className="mr-1.5 h-4 w-4" /> Open verification queue
              </Link>
            </Button>
          </>
        }
      />

      {/* 4 KPI cards distinguishing Registration Base & Programme Base */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Registration Base"
          value={counts.registrationBase}
          hint="All submitted registrations (verified + pending + returned)"
          icon={Users}
        />
        <StatCard
          label="Programme Base"
          value={counts.programmeBase}
          hint={`${verificationRate}% verified by M&E · auto-updates`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Pending verification"
          value={counts.pending}
          hint="Submitted or under M&E review"
          icon={ClipboardCheck}
        />
        <StatCard
          label="Returned & exceptions"
          value={counts.returned + counts.exceptions}
          hint={`${counts.returned} returned · ${counts.exceptions} flagged`}
          icon={ShieldAlert}
        />
      </div>

      {/* Registration Base vs Programme Base explainer + chart */}
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <SectionCard
          title="Registration Base vs Programme Base by institution"
          description="A student enters Programme Base only after an authorised M&E user uploads ID proof and verifies the record."
          action={<Link to="/me/coverage" className="text-xs font-medium text-primary hover:underline">Full coverage stats →</Link>}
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

        <SectionCard title="Verification funnel" description="Live breakdown across status categories">
          <div className="space-y-4 text-xs">
            <div>
              <div className="mb-1 flex justify-between">
                <span className="font-medium">Verified (Programme Base)</span>
                <span className="font-semibold text-emerald-700">{counts.programmeBase} / {counts.registrationBase} ({verificationRate}%)</span>
              </div>
              <Progress value={verificationRate} className="h-2.5" />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-xl border p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Submitted / Under review</p>
                <p className="mt-1 font-heading text-xl font-semibold">{counts.pending}</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Returned for correction</p>
                <p className="mt-1 font-heading text-xl font-semibold text-amber-700">{counts.returned}</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Duplicate / Exceptions</p>
                <p className="mt-1 font-heading text-xl font-semibold text-destructive">{counts.exceptions}</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">ID docs attached</p>
                <p className="mt-1 font-heading text-xl font-semibold">{students.filter((s) => Boolean(s.id_document)).length}</p>
              </div>
            </div>

            <div className="rounded-xl bg-secondary/40 p-3 text-[11px] text-muted-foreground">
              Duplicate records detected: <strong className="text-foreground">{counts.duplicates}</strong>. Students never upload ID documents themselves — M&amp;E attaches and verifies ID proof.
            </div>
          </div>
        </SectionCard>
      </div>

      {/* District-wise & Class-wise Statistics Summary */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="District-wise statistics"
          description="Registration Base vs Programme Base coverage across districts"
          action={<Link to="/me/coverage" className="text-xs font-medium text-primary hover:underline">Export report →</Link>}
        >
          <div className="space-y-2.5 text-xs">
            {districtStats.map(([name, val]) => {
              const rate = val.reg ? Math.round((val.prog / val.reg) * 100) : 0;
              return (
                <div key={name} className="rounded-xl border p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-semibold">{name}</span>
                    <span className="text-muted-foreground">
                      Reg: <strong className="text-foreground">{val.reg}</strong> · Prog: <strong className="text-emerald-700">{val.prog}</strong> ({rate}%)
                    </span>
                  </div>
                  <Progress value={rate} className="h-1.5" />
                </div>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard
          title="Class-wise & institution summary"
          description={`${Object.keys(institutionMap).length} institutions active across ${classStats.length} class levels`}
          action={<Link to="/me/coverage" className="text-xs font-medium text-primary hover:underline">All breakdowns →</Link>}
        >
          <div className="grid gap-2 sm:grid-cols-2 text-xs">
            {classStats.map(([cls, val]) => (
              <div key={cls} className="flex items-center justify-between rounded-xl border p-3">
                <span className="font-semibold">{cls}</span>
                <span className="text-muted-foreground">
                  <strong className="text-foreground">{val.reg}</strong> reg · <strong className="text-emerald-700">{val.prog}</strong> ver
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Pending queue preview & Recent M&E activity */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="Next records awaiting verification"
          description="Open any record to attach ID proof and verify into Programme Base"
          action={<Link to="/me/queue" className="text-xs font-medium text-primary hover:underline">Manage all →</Link>}
        >
          {awaitingReview.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">All pending registrations have been reviewed.</p>
          ) : (
            <div className="space-y-2.5">
              {awaitingReview.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border p-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{s.full_name} <span className="font-normal text-muted-foreground">· {s.student_ref}</span></p>
                    <p className="truncate text-[11px] text-muted-foreground">{s.school} · {s.grade}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant="secondary">{s.registration_status.replaceAll("_", " ")}</Badge>
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/me/queue?student=${encodeURIComponent(s.student_ref)}`}>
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
          title="Recent M&E review activity"
          description="Latest verification decisions & uploads"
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

      {/* Navigation Directory */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { to: "/me/queue", title: "Registration queue", desc: "Register on behalf, attach ID proof & verify", icon: ClipboardCheck },
          { to: "/me/uploads", title: "Bulk upload & duplicates", desc: "Import CSV/Excel & flag duplicate records", icon: FileUp },
          { to: "/me/coverage", title: "Coverage & statistics", desc: "District, block, institution & class stats", icon: Database },
          { to: "/me/activity", title: "Review history", desc: "Audit trail of M&E verification actions", icon: FileClock },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.to} to={card.to} className="flex items-start gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold">{card.title}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{card.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
