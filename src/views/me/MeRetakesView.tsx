"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Eye, KeyRound, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { reviewRetakeRequest } from "@/lib/demoStoreOps";
import { hasRbacPermission } from "@/lib/rbac";
import { workspaceOf } from "@/lib/workspaces";
import { useAuth } from "@/lib/AuthContext";
import { formatDateTime } from "@/lib/format";

export default function MeRetakesView() {
  const { retakeRequests, assessments, counts, refresh } = useMe();
  const { user } = useAuth();
  const canApproveRetake = hasRbacPermission(workspaceOf(user), "retake_manage", "approve");

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selected, setSelected] = useState<any | null>(null);
  const [remarks, setRemarks] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return retakeRequests.filter((r: any) => {
      const d = String(r.requested_at || "").slice(0, 10);
      const qOk = !q || `${r.request_ref} ${r.student_name} ${r.student_ref} ${r.institution} ${r.reason}`.toLowerCase().includes(q);
      const stOk = statusFilter === "all" || r.status === statusFilter;
      const fOk = !dateFrom || d >= dateFrom;
      const tOk = !dateTo || d <= dateTo;
      return qOk && stOk && fOk && tOk;
    });
  }, [retakeRequests, query, statusFilter, dateFrom, dateTo]);

  const paged = visible.slice((page - 1) * pageSize, page * pageSize);

  const studentPriorReports = useMemo(() => {
    if (!selected) return [];
    return assessments.filter((a: any) => a.student_ref === selected.student_ref);
  }, [assessments, selected]);

  function handleDecision(decision: "approved" | "rejected") {
    if (!selected) return;
    if (!canApproveRetake) {
      toast.error("Retake approval/rejection is restricted for M&E in Super Admin RBAC.");
      return;
    }
    if (!remarks.trim()) {
      toast.error("Please add mandatory M&E remarks before approving or rejecting a retake request.");
      return;
    }
    const updated = reviewRetakeRequest({
      requestId: selected.id,
      decision,
      remarks,
      reviewerName: (user as { full_name?: string })?.full_name || "M&E Coordinator",
    });
    refresh();
    setSelected(null);
    setRemarks("");
    toast.success(
      decision === "approved"
        ? `Approved retake! New code ${updated.issued_code} issued to ${updated.student_name}.`
        : "Retake request rejected with remarks.",
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="M&E · Retake governance"
        title="Assessment retake request approvals"
        description={`Pending Approval: ${counts.retakePending} · Approved: ${counts.retakeApproved}. Students can retake only after M&E approval issues a new test code.`}
      />

      <SectionCard
        title={`Retake requests (${visible.length})`}
        description="Inspect prior assessment attempts and approve or reject retake eligibility with mandatory remarks"
      >
        <div className="space-y-4">
          <FilterBar
            searchValue={query}
            onSearchChange={(v) => { setQuery(v); setPage(1); }}
            searchPlaceholder="Search student, ref, request ID or reason…"
            selects={[
              {
                key: "status",
                label: "Approval Status",
                value: statusFilter,
                onChange: (v) => { setStatusFilter(v); setPage(1); },
                options: [
                  { value: "pending_approval", label: "Pending Approval" },
                  { value: "approved", label: "Approved" },
                  { value: "rejected", label: "Rejected" },
                ],
              },
            ]}
            dateRange={{
              from: dateFrom,
              to: dateTo,
              onFromChange: (v) => { setDateFrom(v); setPage(1); },
              onToChange: (v) => { setDateTo(v); setPage(1); },
              label: "Requested:",
            }}
            onClearAll={() => {
              setQuery("");
              setStatusFilter("all");
              setDateFrom("");
              setDateTo("");
              setPage(1);
            }}
            filteredCount={visible.length}
            totalCount={retakeRequests.length}
          />

          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="py-2.5">Request Ref</th>
                  <th>Student</th>
                  <th>Institution</th>
                  <th>Prior Attempts</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Issued Code</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((r: any) => (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="py-3 font-mono font-semibold">{r.request_ref}</td>
                    <td>
                      <p className="font-medium">{r.student_name}</p>
                      <p className="text-muted-foreground">{r.student_ref}</p>
                    </td>
                    <td className="text-muted-foreground">{r.institution}</td>
                    <td>Attempt #{r.previous_attempt} ({r.previous_date})</td>
                    <td className="max-w-[240px] truncate text-muted-foreground">{r.reason}</td>
                    <td>
                      <Badge variant={r.status === "approved" ? "default" : r.status === "rejected" ? "destructive" : "secondary"}>
                        {r.status.replaceAll("_", " ")}
                      </Badge>
                    </td>
                    <td className="font-mono text-primary">{r.issued_code || "—"}</td>
                    <td className="text-right">
                      <Button size="sm" variant="outline" onClick={() => { setSelected(r); setRemarks(r.remarks || ""); }}>
                        <Eye className="mr-1 h-3.5 w-3.5" /> {r.status === "pending_approval" ? "Review" : "View"}
                      </Button>
                    </td>
                  </tr>
                ))}
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-muted-foreground">No retake requests match your filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <PaginationBar page={page} pageSize={pageSize} total={visible.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </div>
      </SectionCard>

      <Dialog open={!!selected} onOpenChange={(v) => !v && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Review assessment retake request</DialogTitle>
            <DialogDescription>{selected?.request_ref} · {selected?.student_name} ({selected?.student_ref})</DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl bg-secondary/40 p-3.5">
                <p><strong>Student reason:</strong> {selected.reason}</p>
                <p className="mt-1 text-muted-foreground">Requested on {formatDateTime(selected.requested_at)}</p>
              </div>

              <div className="rounded-xl border p-3.5">
                <p className="font-semibold">Previous assessment history ({studentPriorReports.length})</p>
                {studentPriorReports.length === 0 ? (
                  <p className="mt-1 text-muted-foreground">No prior report details recorded.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {studentPriorReports.map((a: any, idx: number) => (
                      <li key={a.id} className="rounded-md bg-secondary/30 px-2.5 py-1.5">
                        <strong>Attempt #{a.attempt_number || idx + 1}</strong> · {a.completed_on || a.taken_date} · Code: <span className="font-mono">{a.test_code || "—"}</span> · {a.mbti_type} ({a.interest_primary})
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ret-remarks">M&amp;E review remarks (mandatory)</Label>
                <Textarea
                  id="ret-remarks"
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Explain why retake is approved (to issue new code) or rejected"
                />
              </div>

              {selected.issued_code && (
                <p className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 font-mono text-emerald-800">
                  <KeyRound className="h-4 w-4" /> New test code issued: {selected.issued_code}
                </p>
              )}
            </div>
          )}
          <DialogFooter className="flex-wrap gap-2">
            {selected?.status === "pending_approval" && (
              canApproveRetake ? (
                <>
                  <Button variant="outline" onClick={() => handleDecision("rejected")}>
                    <XCircle className="mr-1.5 h-3.5 w-3.5" /> Reject retake
                  </Button>
                  <Button onClick={() => handleDecision("approved")}>
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Approve &amp; issue new test code
                  </Button>
                </>
              ) : (
                <p className="text-xs text-rose-700">Retake approval action is restricted by Super Admin RBAC.</p>
              )
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
