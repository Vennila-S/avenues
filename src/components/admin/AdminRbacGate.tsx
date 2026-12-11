"use client";

import type { ReactNode } from "react";
import { Link } from "@/lib/router";
import { RestrictedBlock, btn } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/lib/AuthContext";
import { hasRbacPermission, type RbacActionMode } from "@/lib/rbac";
import { workspaceOf } from "@/lib/workspaces";

type AdminRbacGateProps = {
  resourceKey: string;
  mode?: RbacActionMode;
  title: string;
  description?: string;
  children: ReactNode;
};

/** Blocks Admin pages when Super Admin Role & Permissions deny the resource. Super Admin always passes. */
export function AdminRbacGate({ resourceKey, mode = "view", title, description, children }: AdminRbacGateProps) {
  const { user } = useAuth();
  const allowed = hasRbacPermission(workspaceOf(user), resourceKey, mode);

  if (!allowed) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Admin workspace"
          title={title}
          description={
            description ||
            "This page needs a permission Super Admin has not granted to your account yet."
          }
        />
        <RestrictedBlock
          title="This action is restricted. Please contact your Super Admin for the required access."
          message="Only options granted in Super Admin → Roles & permissions are visible and accessible in the Admin workspace. Governance tools (accounts, master data, programme settings) stay with Super Admin."
        />
        <div className="flex justify-center">
          <Link to="/admin" className={btn.outline}>
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
