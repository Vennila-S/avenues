"use client";

import { Compass, Crown, Users } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { StatCard } from "@/components/common/StatCard";
import { Loading } from "@/components/common/Loading";
import { EmptyState } from "@/components/common/EmptyState";
import { StatusPill } from "@/components/common/StatusPill";
import { inputClass } from "@/components/common/FormField";
import { PathwayDialog } from "@/components/super-admin/PathwayDialog";
import { WORKSPACES } from "@/lib/workspaces";

function SuperAdminWorkspace() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const users = useCollection(() => (isAdmin ? base44.entities.User.list() : []), [isAdmin]);
  const pathways = useCollection(
    () => base44.entities.Pathway.list({ sort: "-created_date", limit: 100 }),
    [],
  );

  async function SuperAdminPage(userId, workspace) {
    try {
      await base44.entities.User.update(userId, { workspace: workspace || null });
      toast.success("Workspace access updated");
      users.refresh();
    } catch (err) {
      toast.error(err.message || "Could not update access");
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Super admin workspace"
        title="Access & catalogue"
        description="Decide which workspace each account opens, and keep the careers catalogue current."
      />

      {!isAdmin ? (
        <EmptyState
          title="Super admin access required"
          description="Only app admins can assign workspaces or edit the catalogue."
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="Accounts" value={users.items.length} hint="People with access" icon={Users} />
            <StatCard label="Workspaces" value={WORKSPACES.length} hint="Student to client" icon={Crown} />
            <StatCard label="Pathways" value={pathways.items.length} hint="In the catalogue" icon={Compass} />
          </div>

          <SectionCard
            title="Accounts & workspaces"
            description="An account opens the workspace assigned here; unassigned accounts start in Student."
            bodyClassName="px-0 py-0"
          >
            {users.loading ? (
              <Loading label="Loading accounts…" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left">
                  <thead>
                    <tr className="border-b border-border/70 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                      <th className="px-5 py-2.5 font-medium">Account</th>
                      <th className="px-5 py-2.5 font-medium">Role</th>
                      <th className="px-5 py-2.5 font-medium">Workspace</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {users.items.map((account) => (
                      <tr key={account.id}>
                        <td className="px-5 py-3">
                          <p className="text-[13px] font-medium">{account.full_name || "Unnamed"}</p>
                          <p className="text-[11px] text-muted-foreground">{account.email}</p>
                        </td>
                        <td className="px-5 py-3">
                          <StatusPill value={account.role} />
                        </td>
                        <td className="px-5 py-3">
                          <select
                            value={account.workspace || ""}
                            onChange={(event) => assignWorkspace(account.id, event.target.value)}
                            className={`${inputClass} h-9 w-44 text-[12.5px]`}
                          >
                            <option value="">Unassigned (Student)</option>
                            {WORKSPACES.map((workspace) => (
                              <option key={workspace.key} value={workspace.key}>
                                {workspace.label}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Careers catalogue"
            description="Shown to students, matched to their stream"
            action={<PathwayDialog onSaved={pathways.refresh} />}
            bodyClassName="px-0 py-0"
          >
            {pathways.loading ? (
              <Loading label="Loading pathways…" />
            ) : pathways.items.length === 0 ? (
              <div className="px-5 py-5">
                <EmptyState title="No pathways yet" description="Add the first pathway to guide students." />
              </div>
            ) : (
              <ul className="divide-y divide-border/70">
                {pathways.items.map((pathway) => (
                  <li key={pathway.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium">{pathway.title}</p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
                        {pathway.stream} · {pathway.entrance_exams || "No entrance exam"}
                      </p>
                    </div>
                    <StatusPill value={pathway.demand} />
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </>
      )}
    </div>
  );
}

export default SuperAdminPage;
