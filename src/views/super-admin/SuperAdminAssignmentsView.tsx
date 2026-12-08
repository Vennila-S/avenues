"use client";

import { useState } from "react";
import { GraduationCap, History, Sparkles, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export default function SuperAdminAssignmentsView() {
  const { sa, students, requests, sessions, followUps, mutate } = useSuperAdmin();
  const [selectedStudentRef, setSelectedStudentRef] = useState(students[0]?.student_ref || "");
  const [selectedCounsellorEmail, setSelectedCounsellorEmail] = useState(
    (sa.accounts || []).find((a: any) => a.workspace === "counsellor")?.email || "counsellor@demo.avenues.local",
  );
  const [counModal, setCounModal] = useState(false);
  const [newCoun, setNewCoun] = useState({ full_name: "", email: "", scope: "Shillong Career Cell" });

  const counsellors = (sa.accounts || []).filter((a: any) => a.workspace === "counsellor");
  const assignments = sa.assignments || [];
  const modules = sa.assessmentModules || [];
  const settings = sa.programmeSettings || {};

  function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    const stu = students.find((s) => s.student_ref === selectedStudentRef);
    const coun = counsellors.find((c: any) => c.email === selectedCounsellorEmail);
    if (!stu || !coun) return;

    mutate(
      "Reassigned student counsellor",
      `${stu.student_ref} (${stu.full_name})`,
      `Assigned to ${coun.full_name} (counselling history preserved on student profile)`,
      (state, store) => {
        const target = (store.Student || []).find((s: any) => s.student_ref === stu.student_ref);
        if (target) {
          target.counsellor_email = coun.email;
          target.counsellor_name = coun.full_name;
        }
        const existing = state.assignments.find((a: any) => a.student_ref === stu.student_ref);
        if (existing) {
          existing.counsellor_name = coun.full_name;
          existing.counsellor_email = coun.email;
          existing.assigned_on = new Date().toISOString().slice(0, 10);
          existing.history_count = (existing.history_count || 1) + 1;
        } else {
          state.assignments.unshift({
            id: `asgn-${Date.now()}`,
            student_ref: stu.student_ref,
            student_name: stu.full_name,
            institution: stu.school,
            counsellor_name: coun.full_name,
            counsellor_email: coun.email,
            assigned_on: new Date().toISOString().slice(0, 10),
            history_count: 1,
          });
        }
      },
    );
    toast.success(`Assigned ${stu.full_name} to ${coun.full_name}. Prior counselling records remain linked.`);
  }

  function handleCreateCounsellor(e: React.FormEvent) {
    e.preventDefault();
    if (!newCoun.full_name.trim() || !newCoun.email.trim()) return;
    mutate(
      "Created counsellor account",
      `${newCoun.full_name} (${newCoun.email})`,
      `Scope: ${newCoun.scope}`,
      (state, store) => {
        const created = {
          id: `acc-${Date.now()}`,
          full_name: newCoun.full_name.trim(),
          email: newCoun.email.trim(),
          workspace: "counsellor",
          scope: newCoun.scope.trim() || "District Career Cell",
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
        });
      },
    );
    setCounModal(false);
    setNewCoun({ full_name: "", email: "", scope: "Shillong Career Cell" });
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin · Counsellors & assessment controls"
        title="Counsellor workload, assignments & assessments"
        description="Create counsellor accounts, balance workloads across students (preserving prior records), and configure 106-question assessment availability."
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
                <th>Cell / Scope</th>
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
                const reqCount = requests.filter((r) => String(r.counsellor_email || "").toLowerCase() === emailLower && r.status !== "completed").length;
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
                    <td className="text-emerald-700 font-semibold">{compCount}</td>
                    <td>{fuCount}</td>
                    <td><Badge variant={c.active ? "default" : "secondary"}>{c.active ? "Active" : "Inactive"}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard
          title="Assign / reassign student to counsellor"
          description="Counselling history remains permanently linked to the student profile across reassignments."
        >
          <form onSubmit={handleAssign} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="sa-asgn-stu">Student</Label>
              <select
                id="sa-asgn-stu"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={selectedStudentRef}
                onChange={(e) => setSelectedStudentRef(e.target.value)}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.student_ref}>
                    {s.full_name} ({s.student_ref} · {s.school})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sa-asgn-coun">Counsellor</Label>
              <select
                id="sa-asgn-coun"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={selectedCounsellorEmail}
                onChange={(e) => setSelectedCounsellorEmail(e.target.value)}
              >
                {counsellors.map((c: any) => (
                  <option key={c.id} value={c.email}>
                    {c.full_name} ({c.scope})
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit">
              <GraduationCap className="mr-1.5 h-4 w-4" /> Save assignment
            </Button>
          </form>

          <div className="mt-5 space-y-2 border-t border-border pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Current assignments</p>
            {assignments.map((row: any) => (
              <div key={row.id} className="flex items-center justify-between gap-2 rounded-xl border p-3 text-xs">
                <div>
                  <p className="font-semibold">{row.student_name} <span className="font-normal text-muted-foreground">({row.student_ref})</span></p>
                  <p className="text-[11px] text-muted-foreground">Coach: {row.counsellor_name} · Assigned {row.assigned_on}</p>
                </div>
                <Badge variant="outline" className="gap-1">
                  <History className="h-3 w-3" /> {row.history_count || 1} record(s) linked
                </Badge>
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

      <Dialog open={counModal} onOpenChange={setCounModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create counsellor account</DialogTitle>
            <DialogDescription>Provision a new Career Coach directly linked to Student assignments.</DialogDescription>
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
              <Label htmlFor="coun-scope">Career cell / district scope</Label>
              <Input id="coun-scope" value={newCoun.scope} onChange={(e) => setNewCoun({ ...newCoun, scope: e.target.value })} />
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
