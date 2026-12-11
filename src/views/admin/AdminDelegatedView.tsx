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
  { resourceKey: string; mode: RbacActionMode; title: string; description: string; scope: "me" | "sa" }
> = {
  verify: {
    resourceKey: "me_verification",
    mode: "approve",
    title: "Verification queue",
    description: "Review submitted registrations, check documents, return records for correction, or verify into Programme Base.",
    scope: "me",
  },
  retakes: {
    resourceKey: "retake_manage",
    mode: "approve",
    title: "Retake approvals",
    description: "Inspect prior attempts, then approve or reject retake requests with mandatory remarks and a new test code.",
    scope: "me",
  },
  accounts: {
    resourceKey: "accounts_roles",
    mode: "view",
    title: "User accounts",
    description: "Create, edit, activate or deactivate accounts and assign roles across Admin, M&E, Counsellor, Client and Student.",
    scope: "sa",
  },
  permissions: {
    resourceKey: "accounts_roles",
    mode: "approve",
    title: "Roles & permissions",
    description: "Set what each role can view, edit, approve or export — including granting Admin delegated Super Admin powers.",
    scope: "sa",
  },
  assignments: {
    resourceKey: "counsellor_assign",
    mode: "view",
    title: "Counsellor & modules",
    description: "Assign student groups to counsellors, monitor caseload, and manage assessment module access.",
    scope: "sa",
  },
  master: {
    resourceKey: "master_data",
    mode: "edit",
    title: "Master data",
    description: "Add or bulk-upload districts, blocks, institutions, classes, categories and academic years used in registration.",
    scope: "sa",
  },
  settings: {
    resourceKey: "programme_settings",
    mode: "approve",
    title: "Programme settings",
    description: "Configure registration, assessment and privacy rules, and approve sensitive changes escalated by Admins.",
    scope: "sa",
  },
  audit: {
    resourceKey: "programme_settings",
    mode: "export",
    title: "Audit trail",
    description: "Search the full student lifecycle audit log and download CSV, Excel, PDF or impact annexures.",
    scope: "sa",
  },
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
    <AdminRbacGate resourceKey={cfg.resourceKey} mode={cfg.mode} title={cfg.title} description={cfg.description}>
      {cfg.scope === "me" ? (
        <MeProvider allowDelegatedAdmin>{inner}</MeProvider>
      ) : (
        <SuperAdminProvider allowDelegatedAdmin>{inner}</SuperAdminProvider>
      )}
    </AdminRbacGate>
  );
}
