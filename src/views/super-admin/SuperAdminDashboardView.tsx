"use client";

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
  UploadCloud,
  Users,
} from "lucide-react";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";

export default function SuperAdminDashboardView() {
  const { sa, students, assessments, requests, sessions, groups, followUps, corrections } = useSuperAdmin();

  const accounts = sa.accounts || [];
  const activeAccounts = accounts.filter((a: any) => a.active).length;
  const regBase = students.length;
  const progBase = students.filter((s) => s.registration_status === "verified").length;
  const completedAssessments = assessments.filter((a) => a.status === "completed").length || students.filter((s) => s.assessment_status === "completed").length;
  const avgReadiness = assessments.length
    ? Math.round(assessments.reduce((sum, a) => sum + Number(a.score || 0), 0) / assessments.length)
    : 0;
  const totalSessionsCompleted =
    sessions.filter((s) => s.status === "completed").length + groups.filter((g) => g.status === "completed").length;
  const pendingApprovals = (sa.sensitiveApprovals || []).filter((a: any) => a.status === "pending");
  const auditTrail = sa.auditTrail || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin workspace · Highest platform authority"
        title="Platform governance & oversight"
        description="Complete administrative control across user accounts, RBAC permissions, master data, programme rules, audit trails and all inherited Admin operations."
        actions={
          <>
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

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active user accounts" value={`${activeAccounts} / ${accounts.length}`} hint={`${accounts.length - activeAccounts} deactivated · 6 roles`} icon={Users} />
        <StatCard label="Reg. / Prog. Base" value={`${regBase} / ${progBase}`} hint="Submitted vs M&E verified" icon={CheckCircle2} />
        <StatCard label="Assessment stats" value={completedAssessments} hint={`Avg readiness: ${avgReadiness}/100 · ${assessments.length} records`} icon={GraduationCap} />
        <StatCard label="Counselling & audit" value={`${totalSessionsCompleted} done`} hint={`${requests.length} requests · ${auditTrail.length} audit logs`} icon={Activity} />
      </div>

      {/* Platform Assessment, Counselling & Activity Overview */}
      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard title="Assessment breakdown" description="106-question test progress across Programme Base">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Completed</p>
              <p className="mt-1 font-heading text-lg font-semibold text-emerald-700">{completedAssessments}</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Pending / In progress</p>
              <p className="mt-1 font-heading text-lg font-semibold">{Math.max(0, progBase - completedAssessments)}</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Avg readiness</p>
              <p className="mt-1 font-heading text-lg font-semibold text-primary">{avgReadiness}/100</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Enabled modules</p>
              <p className="mt-1 font-heading text-lg font-semibold">{(sa.assessmentModules || []).filter((m: any) => m.enabled).length}</p>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Counselling activity" description="1-on-1, group sessions & follow-ups">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border p-3">
              <p className="text-[10px] uppercase text-muted-foreground">1-on-1 requests</p>
              <p className="mt-1 font-heading text-lg font-semibold">{requests.length}</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Group cohorts</p>
              <p className="mt-1 font-heading text-lg font-semibold">{groups.length}</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Sessions completed</p>
              <p className="mt-1 font-heading text-lg font-semibold text-emerald-700">{totalSessionsCompleted}</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Open follow-ups</p>
              <p className="mt-1 font-heading text-lg font-semibold">{followUps.filter((f) => f.status !== "closed").length}</p>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Master & governance health" description="Configured infrastructure & approvals">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Institutions</p>
              <p className="mt-1 font-heading text-lg font-semibold">{sa.masterData?.institutions?.length || 0}</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Districts / Blocks</p>
              <p className="mt-1 font-heading text-lg font-semibold">{sa.masterData?.districts?.length || 0} / {sa.masterData?.blocks?.length || 0}</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Pending approvals</p>
              <p className="mt-1 font-heading text-lg font-semibold text-amber-700">{pendingApprovals.length}</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Total audit logs</p>
              <p className="mt-1 font-heading text-lg font-semibold">{auditTrail.length}</p>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Role Hierarchy Banner */}
      <SectionCard
        title="Role hierarchy: Super Admin vs regular Admin"
        description="Super Admin includes every Admin capability plus exclusive governance controls that regular Admins are blocked from accessing."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-primary/25 bg-primary/5 p-4">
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

          <div className="rounded-xl border border-border bg-secondary/30 p-4">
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
                <div key={item.id} className="rounded-xl border p-3">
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
              {corrections.length} Admin data correction(s) recorded across student profiles.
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

      {/* Quick Page Directory */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { to: "/super-admin/accounts", title: "User accounts", desc: "Create & manage all 6 roles", icon: Users },
          { to: "/super-admin/permissions", title: "Roles & permissions", desc: "Interactive RBAC access matrix", icon: ShieldCheck },
          { to: "/super-admin/assignments", title: "Assignments & modules", desc: "Counsellors & assessment controls", icon: GraduationCap },
          { to: "/super-admin/audit", title: "Audit trail", desc: "Full platform activity & exports", icon: FileClock },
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
