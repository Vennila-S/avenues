"use client";

import { AdminRbacGate } from "@/components/admin/AdminRbacGate";
import { MeProvider } from "@/components/me/MeProvider";
import { SuperAdminProvider } from "@/components/super-admin/SuperAdminProvider";
import type { RbacActionMode } from "@/lib/rbac";
import MeQueueView from "@/views/me/MeQueueView";
import MeRetakesView from "@/views/me/MeRetakesView";
import SuperAdminAccountsView from "@/views/super-admin/SuperAdminAccountsView";
import SuperAdminAssignmentsView from "@/views/super-admin/SuperAdminAssignmentsView";
import SuperAdminAuditView from "@/views/super-admin/SuperAdminAuditView";
import SuperAdminMasterView from "@/views/super-admin/SuperAdminMasterView";
import SuperAdminPermissionsView from "@/views/super-admin/SuperAdminPermissionsView";
import SuperAdminSettingsView from "@/views/super-admin/SuperAdminSettingsView";

export type AdminDelegatedKind =
  | "verify"
  | "retakes"
  | "accounts"
  | "permissions"
  | "assignments"
  | "master"
  | "settings"
  | "audit";

const CONFIG: Record<
  AdminDelegatedKind,
  { resourceKey: string; mode: RbacActionMode; title: string; scope: "me" | "sa" }
> = {
  verify: { resourceKey: "me_verification", mode: "approve", title: "Verification queue", scope: "me" },
  retakes: { resourceKey: "retake_manage", mode: "approve", title: "Retake approvals", scope: "me" },
  accounts: { resourceKey: "accounts_roles", mode: "view", title: "User accounts", scope: "sa" },
  permissions: { resourceKey: "accounts_roles", mode: "approve", title: "Roles & permissions", scope: "sa" },
  assignments: { resourceKey: "counsellor_assign", mode: "view", title: "Counsellor & modules", scope: "sa" },
  master: { resourceKey: "master_data", mode: "edit", title: "Master data", scope: "sa" },
  settings: { resourceKey: "programme_settings", mode: "approve", title: "Programme settings", scope: "sa" },
  audit: { resourceKey: "programme_settings", mode: "approve", title: "Audit trail", scope: "sa" },
};

export default function AdminDelegatedView({ kind }: { kind: AdminDelegatedKind }) {
  const cfg = CONFIG[kind];
  const inner =
    kind === "verify" ? (
      <MeQueueView />
    ) : kind === "retakes" ? (
      <MeRetakesView />
    ) : kind === "accounts" ? (
      <SuperAdminAccountsView />
    ) : kind === "permissions" ? (
      <SuperAdminPermissionsView />
    ) : kind === "assignments" ? (
      <SuperAdminAssignmentsView />
    ) : kind === "master" ? (
      <SuperAdminMasterView />
    ) : kind === "settings" ? (
      <SuperAdminSettingsView />
    ) : (
      <SuperAdminAuditView />
    );

  return (
    <AdminRbacGate resourceKey={cfg.resourceKey} mode={cfg.mode} title={cfg.title}>
      {cfg.scope === "me" ? (
        <MeProvider allowDelegatedAdmin>{inner}</MeProvider>
      ) : (
        <SuperAdminProvider allowDelegatedAdmin>{inner}</SuperAdminProvider>
      )}
    </AdminRbacGate>
  );
}
