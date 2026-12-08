"use client";

import { useMemo, useState } from "react";
import { Pencil, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { WORKSPACES } from "@/lib/workspaces";

export default function SuperAdminAccountsView() {
  const { sa, search: globalSearch, mutate } = useSuperAdmin();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");
  const [sortBy, setSortBy] = useState("full_name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [draft, setDraft] = useState({
    full_name: "",
    email: "",
    workspace: "me",
    scope: "East Khasi Hills",
  });
  const [editDraft, setEditDraft] = useState({
    full_name: "",
    email: "",
    workspace: "admin",
    scope: "",
  });

  const accounts = sa.accounts || [];
  const scopes = useMemo(
    () => [...new Set(accounts.map((a: any) => a.scope).filter(Boolean))] as string[],
    [accounts],
  );
  const effectiveQuery = (query || globalSearch).trim().toLowerCase();

  const visible = useMemo(() => {
    return [...accounts]
      .filter((acc: any) => {
        const qOk = !effectiveQuery || `${acc.full_name} ${acc.email} ${acc.scope}`.toLowerCase().includes(effectiveQuery);
        const rOk = roleFilter === "all" || acc.workspace === roleFilter;
        const stOk = statusFilter === "all" || (statusFilter === "active" ? acc.active : !acc.active);
        const scOk = scopeFilter === "all" || acc.scope === scopeFilter;
        return qOk && rOk && stOk && scOk;
      })
      .sort((a: any, b: any) => {
        const factor = sortDir === "asc" ? 1 : -1;
        if (sortBy === "workspace") return String(a.workspace).localeCompare(String(b.workspace)) * factor;
        return String(a.full_name).localeCompare(String(b.full_name)) * factor;
      });
  }, [accounts, effectiveQuery, roleFilter, statusFilter, scopeFilter, sortBy, sortDir]);

  const paged = visible.slice((page - 1) * pageSize, page * pageSize);

  function updateAccount(id: string, patch: Record<string, any>) {
    const target = accounts.find((a: any) => a.id === id);
    mutate(
      patch.workspace ? "Reassigned user role" : "Updated user account",
      `${target?.full_name} (${target?.email})`,
      Object.entries(patch).map(([k, v]) => `${k}: ${v}`).join(", "),
      (state, store) => {
        state.accounts = state.accounts.map((a: any) => (a.id === id ? { ...a, ...patch } : a));
        if (target) {
          const u = (store.User || []).find((row: any) => row.email === target.email);
          if (u) {
            if (patch.workspace) u.workspace = patch.workspace;
            if (patch.full_name) u.full_name = patch.full_name;
            if (patch.email) u.email = patch.email;
          }
        }
      },
    );
    toast.success("Account updated & synced to login flow");
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (accounts.some((a: any) => a.email.toLowerCase() === draft.email.trim().toLowerCase())) {
      toast.error("An account with this email already exists.");
      return;
    }
    mutate(
      "Created user account",
      `${draft.full_name} (${draft.email})`,
      `Role: ${draft.workspace} · Scope: ${draft.scope}`,
      (state, store) => {
        const created = {
          id: `acc-${Date.now()}`,
          full_name: draft.full_name.trim(),
          email: draft.email.trim(),
          workspace: draft.workspace,
          scope: draft.scope.trim() || "East Khasi Hills",
          active: true,
          last_login: "Ready to sign in",
        };
        state.accounts.unshift(created);
        store.User.unshift({
          id: created.id,
          email: created.email,
          full_name: created.full_name,
          role: draft.workspace === "admin" || draft.workspace === "super_admin" ? "admin" : draft.workspace,
          workspace: draft.workspace,
        });
      },
    );
    setOpen(false);
    setDraft({ full_name: "", email: "", workspace: "me", scope: "East Khasi Hills" });
    toast.success("User account created & available in Sign In flow");
  }

  function openEdit(acc: any) {
    setEditing(acc);
    setEditDraft({
      full_name: acc.full_name || "",
      email: acc.email || "",
      workspace: acc.workspace || "admin",
      scope: acc.scope || "",
    });
  }

  function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    updateAccount(editing.id, {
      full_name: editDraft.full_name.trim(),
      email: editDraft.email.trim(),
      workspace: editDraft.workspace,
      scope: editDraft.scope.trim(),
    });
    setEditing(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin · Account & role management"
        title="All user accounts"
        description="Create, edit, activate/deactivate and assign roles across Super Admin, Admin, M&E, Counsellor, Client and Student accounts. Changes immediately apply in Sign In."
        actions={
          <Button onClick={() => setOpen(true)}>
            <UserPlus className="mr-1.5 h-4 w-4" /> Create account
          </Button>
        }
      />

      <SectionCard
        title={`Platform accounts (${visible.length})`}
        description="Manage M&E, Admin, Counsellor, Student and Client credentials"
      >
        <div className="space-y-4">
          <FilterBar
            searchValue={query}
            onSearchChange={(v) => { setQuery(v); setPage(1); }}
            searchPlaceholder="Search user name, email or district/scope…"
            selects={[
              {
                key: "role",
                label: "Role",
                value: roleFilter,
                onChange: (v) => { setRoleFilter(v); setPage(1); },
                options: WORKSPACES.map((w) => ({ value: w.key, label: w.label })),
              },
              {
                key: "status",
                label: "Account Status",
                value: statusFilter,
                onChange: (v) => { setStatusFilter(v); setPage(1); },
                options: [
                  { value: "active", label: "Active" },
                  { value: "deactivated", label: "Deactivated" },
                ],
              },
              {
                key: "scope",
                label: "District / Scope",
                value: scopeFilter,
                onChange: (v) => { setScopeFilter(v); setPage(1); },
                options: scopes.map((s) => ({ value: s, label: s })),
              },
            ]}
            sort={{
              value: sortBy,
              dir: sortDir,
              options: [
                { value: "full_name", label: "User name" },
                { value: "workspace", label: "Role" },
              ],
              onChange: setSortBy,
              onToggleDir: () => setSortDir((d) => (d === "asc" ? "desc" : "asc")),
            }}
            onClearAll={() => {
              setQuery("");
              setRoleFilter("all");
              setStatusFilter("all");
              setScopeFilter("all");
              setPage(1);
            }}
            filteredCount={visible.length}
            totalCount={accounts.length}
          />

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-3">Account</th>
                  <th>Assigned Role</th>
                  <th>Scope / Area</th>
                  <th>Last activity</th>
                  <th>Status</th>
                  <th className="text-right">Controls</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((acc: any) => (
                  <tr key={acc.id} className="border-b last:border-0">
                    <td className="py-3">
                      <p className="font-medium">{acc.full_name}</p>
                      <p className="text-xs text-muted-foreground">{acc.email}</p>
                    </td>
                    <td>
                      <select
                        aria-label={`Role for ${acc.full_name}`}
                        className="h-9 rounded-md border border-input bg-background px-2 text-xs"
                        value={acc.workspace}
                        onChange={(e) => updateAccount(acc.id, { workspace: e.target.value })}
                      >
                        {WORKSPACES.map((w) => (
                          <option key={w.key} value={w.key}>{w.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="text-xs text-muted-foreground">{acc.scope}</td>
                    <td className="text-xs text-muted-foreground">{acc.last_login || "—"}</td>
                    <td>
                      <Badge variant={acc.active ? "default" : "secondary"}>{acc.active ? "Active" : "Deactivated"}</Badge>
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-2.5">
                        <Button size="sm" variant="ghost" onClick={() => openEdit(acc)}>
                          <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                        </Button>
                        <Switch
                          aria-label={`${acc.active ? "Deactivate" : "Activate"} ${acc.full_name}`}
                          checked={Boolean(acc.active)}
                          onCheckedChange={(active) => updateAccount(acc.id, { active })}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={visible.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </SectionCard>

      {/* Create Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Provision new user account</DialogTitle>
            <DialogDescription>
              Create credentials for M&amp;E, Admin, Counsellor, Client or Student access. Available immediately in the login role flow.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="sa-acc-name">Full name / Representative</Label>
              <Input id="sa-acc-name" required value={draft.full_name} onChange={(e) => setDraft({ ...draft, full_name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sa-acc-email">Email</Label>
              <Input id="sa-acc-email" type="email" required value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sa-acc-role">Role</Label>
              <select
                id="sa-acc-role"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={draft.workspace}
                onChange={(e) => setDraft({ ...draft, workspace: e.target.value })}
              >
                {WORKSPACES.map((w) => (
                  <option key={w.key} value={w.key}>{w.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sa-acc-scope">Assigned district / institution scope</Label>
              <Input id="sa-acc-scope" value={draft.scope} onChange={(e) => setDraft({ ...draft, scope: e.target.value })} />
            </div>
            <DialogFooter>
              <Button type="submit">Create account</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit user account</DialogTitle>
            <DialogDescription>Update name, email, role or scope for {editing?.full_name}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="sa-ed-name">Full name</Label>
              <Input id="sa-ed-name" required value={editDraft.full_name} onChange={(e) => setEditDraft({ ...editDraft, full_name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sa-ed-email">Email</Label>
              <Input id="sa-ed-email" type="email" required value={editDraft.email} onChange={(e) => setEditDraft({ ...editDraft, email: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sa-ed-role">Assigned Role</Label>
              <select
                id="sa-ed-role"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={editDraft.workspace}
                onChange={(e) => setEditDraft({ ...editDraft, workspace: e.target.value })}
              >
                {WORKSPACES.map((w) => (
                  <option key={w.key} value={w.key}>{w.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sa-ed-scope">Scope / District / Institution</Label>
              <Input id="sa-ed-scope" value={editDraft.scope} onChange={(e) => setEditDraft({ ...editDraft, scope: e.target.value })} />
            </div>
            <DialogFooter>
              <Button type="submit">Save changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
