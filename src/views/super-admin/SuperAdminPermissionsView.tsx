"use client";

import { Download, History, LockKeyhole, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf } from "@/lib/reportExports";
import { formatDateTime } from "@/lib/format";

const ROLE_COLUMNS = [
  { key: "student", label: "Student", options: ["Own", "Take assigned", "Permitted summary", "Own PDF", "—"] },
  { key: "me", label: "M&E", options: ["All", "Approve", "Return", "View", "M&E exports", "—"] },
  { key: "counsellor", label: "Counsellor", options: ["Assigned", "View results", "View", "Case reports", "—"] },
  { key: "admin", label: "Admin", options: ["Assigned scope", "Permitted", "View only", "View status", "Permitted reports", "Restricted"] },
  { key: "super_admin", label: "Super Admin", options: ["All", "Full control", "Configure & override", "Authorised audit"] },
  { key: "client", label: "Client", options: ["Aggregate only", "Count only", "Aggregate", "Filter", "Impact & annexures", "Restricted", "—"] },
];

export default function SuperAdminPermissionsView() {
  const { sa, mutate } = useSuperAdmin();
  const matrix = sa.rbacMatrix || [];
  const permHistory = (sa.auditTrail || []).filter(
    (e: any) =>
      e.action_type === "permission_change" ||
      String(e.action || "").toLowerCase().includes("permission") ||
      String(e.action || "").toLowerCase().includes("rbac"),
  );

  function changeCell(rowKey: string, roleKey: string, nextVal: string) {
    const row = matrix.find((r: any) => r.key === rowKey);
    mutate(
      "Updated RBAC permission",
      `${row?.label} · ${roleKey}`,
      `Changed ${row?.[roleKey]} → ${nextVal}`,
      (state) => {
        state.rbacMatrix = state.rbacMatrix.map((r: any) =>
          r.key === rowKey ? { ...r, [roleKey]: nextVal } : r,
        );
      },
    );
    toast.success("Permission updated in RBAC matrix");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin · Access governance"
        title="Roles & RBAC permission matrix"
        description="Define what each of the six roles can view, edit, upload, approve or download. Super Admin inherits all Admin permissions with exclusive governance."
      />

      <SectionCard
        title="Interactive role access matrix"
        description="Adjust access levels per capability. Super Admin governance rows remain restricted from regular Admin."
        action={<Badge className="gap-1"><LockKeyhole className="h-3 w-3" /> Super Admin only</Badge>}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-3 pr-3">Capability / Resource</th>
                {ROLE_COLUMNS.map((col) => (
                  <th key={col.key} className="py-3 pr-2">{col.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row: any) => (
                <tr key={row.key} className="border-b last:border-0">
                  <td className="py-3 pr-3 font-medium">{row.label}</td>
                  {ROLE_COLUMNS.map((col) => {
                    const current = row[col.key] || "—";
                    const opts = Array.from(new Set([current, ...col.options]));
                    const lockedSuperAdmin = col.key === "super_admin";
                    return (
                      <td key={col.key} className="py-3 pr-2">
                        {lockedSuperAdmin ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 font-semibold text-primary">
                            <ShieldCheck className="h-3 w-3" /> {current}
                          </span>
                        ) : (
                          <select
                            aria-label={`${row.label} permission for ${col.label}`}
                            value={current}
                            onChange={(e) => changeCell(row.key, col.key, e.target.value)}
                            className={`h-8 rounded-md border px-2 text-xs ${
                              current === "Restricted" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-input bg-background"
                            }`}
                          >
                            {opts.map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard
        title={`Role & permission change history (${permHistory.length})`}
        description="Every RBAC matrix update or role reassignment is logged with actor and timestamp"
        action={
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                downloadTableCsv(
                  "permission-change-history",
                  [
                    { key: "timestamp", label: "Date & Time" },
                    { key: "actor", label: "Performed By" },
                    { key: "action", label: "Action" },
                    { key: "target", label: "Target" },
                    { key: "detail", label: "Details" },
                  ],
                  permHistory,
                )
              }
            >
              <Download className="mr-1 h-3.5 w-3.5" /> CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                downloadTableExcel(
                  "permission-change-history",
                  "Permission Changes",
                  [
                    { key: "timestamp", label: "Date & Time" },
                    { key: "actor", label: "Performed By" },
                    { key: "action", label: "Action" },
                    { key: "target", label: "Target" },
                    { key: "detail", label: "Details" },
                  ],
                  permHistory,
                )
              }
            >
              Excel
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                downloadTablePdf(
                  "permission-change-history",
                  "Role & Permission Change History",
                  "Audit trail of RBAC matrix changes",
                  [
                    { key: "timestamp", label: "Date & Time" },
                    { key: "actor", label: "Actor" },
                    { key: "target", label: "Target" },
                    { key: "detail", label: "Change Detail" },
                  ],
                  permHistory.map((p: any) => ({ ...p, timestamp: formatDateTime(p.timestamp) })),
                )
              }
            >
              PDF
            </Button>
          </div>
        }
      >
        {permHistory.length === 0 ? (
          <p className="py-4 text-xs text-muted-foreground">No permission changes recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="py-2">Date &amp; time</th>
                  <th>Performed by</th>
                  <th>Action</th>
                  <th>Target</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {permHistory.map((item: any) => (
                  <tr key={item.id} className="border-b last:border-0">
                    <td className="py-2.5 text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><History className="h-3 w-3" /> {formatDateTime(item.timestamp)}</span>
                    </td>
                    <td className="font-medium">{item.actor}</td>
                    <td><Badge variant="outline">{item.action}</Badge></td>
                    <td>{item.target}</td>
                    <td className="text-muted-foreground">{item.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
