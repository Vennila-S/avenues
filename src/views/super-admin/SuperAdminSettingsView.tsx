"use client";

import { CheckCircle2, Settings2, ShieldAlert, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { ThemeAppearancePanel } from "@/components/theme/ThemeAppearancePanel";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { syncAdminStudentsFromStudents } from "@/lib/mockData";
import { Switch } from "@/components/ui/switch";

const SETTING_DEFS = [
  { key: "selfRegistrationOpen", title: "Student self-registration open", desc: "Allow students to independently self-register via /student-register" },
  { key: "requireMeIdVerificationForProgrammeBase", title: "Require M&E ID verification for Programme Base", desc: "Only M&E-verified students with ID proof enter Programme Base counts" },
  { key: "studentsCannotUploadIdDocs", title: "Restrict ID uploads to M&E only", desc: "Prevent students from uploading identification documents themselves" },
  { key: "restrictConfidentialNotesToCounsellorAndSuperAdmin", title: "Restrict confidential counselling notes", desc: "Hide counsellor-only clinical notes from Student, Client and regular Admin views" },
  { key: "preserveCounsellingHistoryOnReassign", title: "Preserve counselling history on reassignment", desc: "Keep chronological session records attached to student profile when counsellor changes" },
  { key: "assessmentAccessEnabled", title: "Psychometric assessment access", desc: "Allow students to take assigned assessments in their workspace" },
  { key: "notificationsEnabled", title: "Platform notifications", desc: "Show follow-up, verification and session alerts across workspaces" },
];

export default function SuperAdminSettingsView() {
  const { sa, mutate } = useSuperAdmin();
  const settings = sa.programmeSettings || {};
  const approvals = sa.sensitiveApprovals || [];

  function toggleSetting(key: string, title: string, value: boolean) {
    mutate(
      "Updated programme setting",
      title,
      `Set to ${value ? "enabled" : "disabled"}`,
      (state) => {
        state.programmeSettings[key] = value;
      },
    );
    toast.success(`${title}: ${value ? "enabled" : "disabled"}`);
  }

  function handleApproval(id: string, decision: "approved" | "rejected") {
    const item = approvals.find((a: any) => a.id === id);
    mutate(
      `Sensitive request ${decision}`,
      `${item?.type} · ${item?.student_name}`,
      item?.type === "Record re-verification" && decision === "approved"
        ? `Previous: verified -> Updated: pending_verification (${item?.detail || ""})`
        : item?.detail || "",
      (state, store) => {
        state.sensitiveApprovals = state.sensitiveApprovals.map((a: any) =>
          a.id === id ? { ...a, status: decision } : a,
        );
        if (decision === "approved" && item?.type === "Record re-verification" && item?.student_ref) {
          const target = (store.Student || []).find((s: any) => s.student_ref === item.student_ref);
          if (target) {
            target.registration_status = "pending_verification";
            target.verified_on = "";
            target.verification_note = `Unlocked for re-verification by Super Admin (${item.detail || "correction approved"})`;
          }
          syncAdminStudentsFromStudents(store);
          const adminRow = (store._adminStudents || []).find((s: any) => s.ref === item.student_ref);
          if (adminRow) {
            adminRow.quality = {
              ...(adminRow.quality || {}),
              status: "reverification",
              reverification: true,
            };
          }
          if (!Array.isArray(state.meAudit)) state.meAudit = [];
          state.meAudit.unshift({
            id: `mea-${Date.now()}`,
            student_ref: item.student_ref,
            student_name: item.student_name,
            action: "Unlocked for M&E re-verification",
            status: "pending_verification",
            document: target?.id_document?.name || "—",
            detail: item.detail || "Approved sensitive re-verification request",
            by: "Super Admin",
            at: new Date().toISOString(),
          });
          if (!Array.isArray(store._notifications)) store._notifications = [];
          store._notifications.unshift({
            id: `not-${Date.now()}-sa`,
            student_ref: item.student_ref,
            title: "Profile unlocked for M&E re-verification",
            message: `Sensitive correction approved (${item.detail || "re-verification"}). M&E will complete your re-verification.`,
            type: "verification",
            read: false,
            timestamp: new Date().toISOString(),
          });
        }
      },
    );
    toast.success(`Request ${decision} and recorded in audit trail`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin · Programme rules & sensitive controls"
        title="Programme settings & approvals"
        description="Configure registration parameters, assessment & privacy rules, and approve sensitive data changes escalated by regular Admins."
      />

      <ThemeAppearancePanel />

      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <SectionCard
          title="Programme configuration & access controls"
          description="Changes immediately enforce behaviour across Student, M&E and Admin screens"
          action={<Settings2 className="h-4 w-4 text-primary" />}
        >
          <div className="space-y-3">
            {SETTING_DEFS.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-4 rounded-xl border p-3.5">
                <div>
                  <p className="text-sm font-medium text-foreground">{item.title}</p>
                  <p className="type-muted mt-0.5">{item.desc}</p>
                </div>
                <Switch
                  aria-label={item.title}
                  checked={Boolean(settings[item.key])}
                  onCheckedChange={(val) => toggleSetting(item.key, item.title, val)}
                />
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Sensitive data & administrative approvals"
          description="Exercise Super Admin oversight over sensitive changes"
          action={<ShieldAlert className="h-4 w-4 text-primary" />}
        >
          <div className="space-y-3">
            {approvals.map((item: any) => (
              <div key={item.id} className="rounded-xl border p-3.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-foreground">{item.type}</span>
                  <Badge variant={item.status === "approved" ? "default" : item.status === "rejected" ? "destructive" : "secondary"}>
                    {item.status}
                  </Badge>
                </div>
                <p className="mt-1 font-medium text-foreground">{item.student_name} {item.student_ref !== "—" ? `(${item.student_ref})` : ""}</p>
                <p className="type-muted mt-1">{item.detail}</p>
                <p className="type-meta mt-1">Requested by {item.requested_by} · {item.requested_at}</p>
                {item.status === "pending" && (
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" onClick={() => handleApproval(item.id, "approved")}>
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleApproval(item.id, "rejected")}>
                      <XCircle className="mr-1 h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
