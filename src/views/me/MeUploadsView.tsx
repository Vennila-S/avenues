"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { AlertTriangle, CheckCircle2, Download, FileCheck2, FileUp, ShieldAlert, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  applyBulkDocumentAssignments,
  discardDuplicateConfirmMessage,
  discardDuplicateStudent,
  reviewStudentByME,
} from "@/lib/demoStoreOps";
import { hasRbacPermission } from "@/lib/rbac";
import { workspaceOf } from "@/lib/workspaces";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf } from "@/lib/reportExports";
import { useAuth } from "@/lib/AuthContext";
import { getMockStore } from "@/lib/mockData";
import { formatDate, formatDateTime } from "@/lib/format";

export default function MeUploadsView() {
  const { students, batches, refresh } = useMe();
  const { user } = useAuth();
  const [bulkDocType, setBulkDocType] = useState("School ID Card");
  const [postDocAction, setPostDocAction] = useState<"keep" | "pending_verification" | "verified">("keep");
  const [stagedDocs, setStagedDocs] = useState<
    Array<{ id: string; fileName: string; docType: string; studentId: string; autoMatched: boolean }>
  >([]);
  const [docAttachSummary, setDocAttachSummary] = useState<{ attachedCount: number; transitionedCount: number } | null>(null);
  const role = workspaceOf(user);
  const canDeleteDup = hasRbacPermission(role, "student_records_delete", "delete");
  const canUploadDocs = hasRbacPermission(role, "me_verification", "upload");

  const studentsMissingDocs = useMemo(
    () => students.filter((s) => !(s.documents?.length || s.id_document)),
    [students],
  );

  const orderedStudentOptions = useMemo(() => {
    const missingIds = new Set(studentsMissingDocs.map((s) => s.id));
    return [...students].sort((a, b) => {
      const aMissing = missingIds.has(a.id) ? 0 : 1;
      const bMissing = missingIds.has(b.id) ? 0 : 1;
      if (aMissing !== bMissing) return aMissing - bMissing;
      return String(a.full_name || "").localeCompare(String(b.full_name || ""));
    });
  }, [students, studentsMissingDocs]);

  const dataQuality = useMemo(() => {
    const emailCounts = students.reduce((acc: Record<string, number>, s) => {
      const em = String(s.email || "").toLowerCase();
      if (em) acc[em] = (acc[em] || 0) + 1;
      return acc;
    }, {});

    const duplicates = students.filter(
      (s) => s.duplicate_of || (s.email && emailCounts[String(s.email).toLowerCase()] > 1) || s.registration_status === "exception",
    );
    const missingFields = students.filter(
      (s) => !s.phone?.trim() || !s.date_of_birth?.trim() || !(s.institution || s.school)?.trim() || !s.block?.trim(),
    );
    const incorrectEntries = students.filter((s) => {
      const badEmail = s.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email);
      const badPhone = s.phone && !/^\d{10}$/.test(String(s.phone).replace(/\D/g, ""));
      return badEmail || badPhone;
    });
    const corrections = getMockStore()._corrections || [];

    return { duplicates, missingFields, incorrectEntries, corrections };
  }, [students]);

  function downloadBatchErrors(batch: any) {
    let parsed: any[] = [];
    try {
      parsed = JSON.parse(batch.error_summary || "[]");
    } catch {
      parsed = [];
    }
    if (!parsed.length && (batch.failed > 0 || batch.duplicates > 0)) {
      parsed = [
        {
          row_number: 1,
          full_name: "Flagged record in batch",
          email: "review@student.demo",
          school: batch.file_name,
          grade: "Class X",
          reason: batch.notes || "Duplicate / missing validation error",
        },
      ];
    }
    if (!parsed.length) {
      toast.info("No failed records logged for this batch.");
      return;
    }
    downloadTableCsv(
      `failed-records-${batch.batch_id}`,
      [
        { key: "row_number", label: "Row #" },
        { key: "full_name", label: "Student Name" },
        { key: "email", label: "Email" },
        { key: "school", label: "Institution" },
        { key: "grade", label: "Class" },
        { key: "reason", label: "Reason" },
      ],
      parsed,
    );
  }

  function resolveException(student: any) {
    reviewStudentByME({
      studentId: student.id,
      decision: "pending_verification",
      clearDuplicate: true,
      reason: "Duplicate / data quality discrepancy cleared by M&E; moved to verification review.",
      reviewerName: (user as { full_name?: string })?.full_name || "M&E Coordinator",
    });
    refresh();
    toast.success(`Cleared duplicate flag and moved ${student.student_ref} back to active review.`);
  }

  function handleDiscardDuplicate(student: any) {
    if (!canDeleteDup) {
      toast.error("Duplicate removal is restricted for M&E in Super Admin RBAC.");
      return;
    }
    const actorName = (user as { full_name?: string })?.full_name || "M&E Coordinator";
    if (!window.confirm(discardDuplicateConfirmMessage(student, actorName))) return;
    discardDuplicateStudent(student.id, actorName);
    refresh();
    toast.success(`Discarded duplicate entry ${student.student_ref} so Registration Base stays accurate.`);
  }

  function stageBulkDocumentFiles(fileNames: string[], preferredStudentId = "") {
    if (!canUploadDocs) {
      toast.error("ID document uploads are restricted for M&E in Super Admin RBAC Permissions.");
      return;
    }
    if (!fileNames.length) return;
    const nextItems = fileNames.map((fname, idx) => {
      const lower = fname.toLowerCase();
      const auto = preferredStudentId
        ? students.find((s) => s.id === preferredStudentId)
        : students.find((s) => {
            const refLower = String(s.student_ref || "").toLowerCase();
            const emailPrefix = String(s.email || "").toLowerCase().split("@")[0];
            const firstToken = String(s.full_name || "").trim().toLowerCase().split(/\s+/)[0];
            return (
              (refLower && lower.includes(refLower)) ||
              (emailPrefix && emailPrefix.length >= 3 && lower.includes(emailPrefix)) ||
              (firstToken && firstToken.length >= 4 && lower.includes(firstToken))
            );
          });
      return {
        id: `stdoc-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        fileName: fname,
        docType: bulkDocType,
        studentId: auto?.id || "",
        autoMatched: Boolean(auto && !preferredStudentId),
      };
    });
    setStagedDocs((prev) => [...prev, ...nextItems]);
    setDocAttachSummary(null);
    const matchedNow = nextItems.filter((x) => x.studentId).length;
    toast.info(
      `Staged ${nextItems.length} file(s): ${matchedNow} auto-matched, ${nextItems.length - matchedNow} ready for student selection.`,
    );
  }

  function commitStagedDocuments() {
    const ready = stagedDocs.filter((d) => d.studentId && d.fileName);
    if (!ready.length) {
      toast.error("Assign at least one uploaded file to a registered student before attaching.");
      return;
    }
    const res = applyBulkDocumentAssignments(
      ready.map((d) => ({ studentId: d.studentId, fileName: d.fileName, docType: d.docType })),
      (user as { full_name?: string })?.full_name || "M&E Coordinator",
      postDocAction,
    );
    const remaining = stagedDocs.filter((d) => !d.studentId);
    setStagedDocs(remaining);
    setDocAttachSummary(res);
    refresh();
    toast.success(
      `Attached ${res.attachedCount} ID document(s) to registered students${
        res.transitionedCount ? ` and updated ${res.transitionedCount} status(es)` : ""
      }.`,
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="M&E · Bulk ID documents & data quality"
        title="Bulk ID document upload & data quality"
        description="Upload ID proof files in bulk for newly or already-registered students, resolve duplicate/missing-field discrepancies, and audit import batches."
        actions={
          <Button asChild size="sm" variant="outline">
            <Link to="/me/bulk-registration">
              <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Bulk register students (CSV / Excel)
            </Link>
          </Button>
        }
      />

      {/* Bulk ID Document Matching */}
      <SectionCard
        title="Bulk identification document upload & student matching"
        description="Upload ID proofs for newly bulk-registered OR already-registered students. Files named with a student reference/name auto-match; assign unmatched files manually before attaching."
        action={
          <Button
            size="sm"
            variant="outline"
            disabled={!canUploadDocs}
            onClick={() => stageBulkDocumentFiles(["ekh-2026-001-school-id.pdf", "ekh-2026-006-bonafide.pdf", "unmatched-scan.jpg"])}
          >
            <FileCheck2 className="mr-1.5 h-3.5 w-3.5" /> Load sample 3-file batch
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <select
              aria-label="Default bulk document type"
              disabled={!canUploadDocs}
              value={bulkDocType}
              onChange={(e) => setBulkDocType(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-2.5"
            >
              <option value="School ID Card">School ID Card</option>
              <option value="Aadhaar / Govt ID">Aadhaar / Govt ID</option>
              <option value="Institution Bonafide Letter">Institution Bonafide Letter</option>
              <option value="Transfer / Marks Certificate">Transfer / Marks Certificate</option>
            </select>
            <Input
              type="file"
              multiple
              disabled={!canUploadDocs}
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => {
                const names = Array.from(e.target.files || []).map((f) => f.name);
                stageBulkDocumentFiles(names);
                e.target.value = "";
              }}
              className="max-w-sm"
            />
            <span className="text-muted-foreground">
              {studentsMissingDocs.length} registered student(s) missing ID document
            </span>
          </div>

          {studentsMissingDocs.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs">
              <p className="font-semibold text-amber-950">
                Registered students awaiting ID document ({studentsMissingDocs.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {studentsMissingDocs.slice(0, 8).map((stu) => (
                  <button
                    key={stu.id}
                    type="button"
                    disabled={!canUploadDocs}
                    onClick={() => stageBulkDocumentFiles([`${stu.student_ref.toLowerCase()}-id-proof.pdf`], stu.id)}
                    className="rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-medium text-amber-950 hover:bg-amber-100"
                    title="Stage a sample ID attachment for this student"
                  >
                    + Stage doc for {stu.student_ref} · {stu.full_name}
                  </button>
                ))}
                {studentsMissingDocs.length > 8 && (
                  <span className="self-center text-[11px] text-amber-800">
                    +{studentsMissingDocs.length - 8} more selectable in dropdown below
                  </span>
                )}
              </div>
            </div>
          )}

          {stagedDocs.length > 0 && (
            <div className="space-y-3 rounded-xl border border-border bg-secondary/20 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold">
                  Staged document matching queue ({stagedDocs.filter((d) => d.studentId).length} matched ·{" "}
                  <span className="text-destructive">
                    {stagedDocs.filter((d) => !d.studentId).length} unassigned
                  </span>
                  )
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    aria-label="Status update after document attach"
                    value={postDocAction}
                    onChange={(e) => setPostDocAction(e.target.value as "keep" | "pending_verification" | "verified")}
                    className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                  >
                    <option value="keep">Attach ID doc only (keep status)</option>
                    <option value="pending_verification">Attach & move Pending → Under Review</option>
                    <option value="verified">Attach & Verify into Programme Base (+ issue test code)</option>
                  </select>
                  <Button size="sm" variant="ghost" onClick={() => setStagedDocs([])}>
                    Clear queue
                  </Button>
                  <Button size="sm" onClick={commitStagedDocuments}>
                    <FileUp className="mr-1.5 h-3.5 w-3.5" /> Attach {stagedDocs.filter((d) => d.studentId).length} matched ID(s)
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="py-2">Uploaded ID File</th>
                      <th>Document Type</th>
                      <th>Match to Registered Student</th>
                      <th>Match Status</th>
                      <th className="text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stagedDocs.map((item) => (
                      <tr key={item.id} className="border-b last:border-0">
                        <td className="py-2 font-mono font-medium">{item.fileName}</td>
                        <td>
                          <select
                            aria-label={`Document type for ${item.fileName}`}
                            value={item.docType}
                            onChange={(e) =>
                              setStagedDocs((prev) =>
                                prev.map((d) => (d.id === item.id ? { ...d, docType: e.target.value } : d)),
                              )
                            }
                            className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                          >
                            <option value="School ID Card">School ID Card</option>
                            <option value="Aadhaar / Govt ID">Aadhaar / Govt ID</option>
                            <option value="Institution Bonafide Letter">Institution Bonafide Letter</option>
                            <option value="Transfer / Marks Certificate">Transfer / Marks Certificate</option>
                          </select>
                        </td>
                        <td>
                          <select
                            aria-label={`Assign student for ${item.fileName}`}
                            value={item.studentId}
                            onChange={(e) =>
                              setStagedDocs((prev) =>
                                prev.map((d) =>
                                  d.id === item.id ? { ...d, studentId: e.target.value, autoMatched: false } : d,
                                ),
                              )
                            }
                            className="h-8 w-full max-w-xs rounded-md border border-input bg-background px-2 text-xs"
                          >
                            <option value="">-- Select registered student --</option>
                            {orderedStudentOptions.map((s) => {
                              const hasDoc = Boolean(s.documents?.length || s.id_document);
                              return (
                                <option key={s.id} value={s.id}>
                                  {s.student_ref} · {s.full_name} ({s.registration_status}
                                  {hasDoc ? " · has ID" : " · NO ID"})
                                </option>
                              );
                            })}
                          </select>
                        </td>
                        <td>
                          {item.studentId ? (
                            <Badge variant={item.autoMatched ? "default" : "secondary"}>
                              {item.autoMatched ? "Auto-matched" : "Manual match"}
                            </Badge>
                          ) : (
                            <Badge variant="destructive">Select student</Badge>
                          )}
                        </td>
                        <td className="text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setStagedDocs((prev) => prev.filter((d) => d.id !== item.id))}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {docAttachSummary && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="default">Attached to students: {docAttachSummary.attachedCount}</Badge>
              {docAttachSummary.transitionedCount > 0 && (
                <Badge variant="secondary">Status updated: {docAttachSummary.transitionedCount}</Badge>
              )}
            </div>
          )}
        </div>
      </SectionCard>

      {/* Dedicated Data Quality Panel */}
      <SectionCard
        title="Data quality monitor & correction history"
        description="Inspect duplicate records, missing fields, incorrect entries, and historical corrections"
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              downloadTablePdf(
                "me-data-quality-report",
                "M&E Data Quality & Discrepancy Report",
                `${dataQuality.duplicates.length} duplicates · ${dataQuality.missingFields.length} missing fields · ${dataQuality.incorrectEntries.length} format checks`,
                [
                  { key: "student_ref", label: "Ref" },
                  { key: "full_name", label: "Student" },
                  { key: "email", label: "Email" },
                  { key: "school", label: "Institution" },
                  { key: "registration_status", label: "Status" },
                  { key: "verification_note", label: "Discrepancy Note" },
                ],
                dataQuality.duplicates,
              )
            }
          >
            <Download className="mr-1.5 h-3.5 w-3.5" /> Export Quality PDF
          </Button>
        }
      >
        <Tabs defaultValue="duplicates" className="space-y-4">
          <TabsList className="h-auto flex-wrap justify-start">
            <TabsTrigger value="duplicates">Duplicates &amp; Flags ({dataQuality.duplicates.length})</TabsTrigger>
            <TabsTrigger value="missing">Missing Fields ({dataQuality.missingFields.length})</TabsTrigger>
            <TabsTrigger value="incorrect">Incorrect Entries ({dataQuality.incorrectEntries.length})</TabsTrigger>
            <TabsTrigger value="corrections">Correction History ({dataQuality.corrections.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="duplicates" className="space-y-2.5">
            {dataQuality.duplicates.length === 0 ? (
              <p className="flex items-center gap-2 py-4 text-sm text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> No unresolved duplicates or discrepancies.
              </p>
            ) : (
              dataQuality.duplicates.map((row) => (
                <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-xs">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                    <div>
                      <p className="font-semibold">
                        {row.full_name} · {row.student_ref} <span className="font-normal text-muted-foreground">({row.email})</span>
                      </p>
                      <p className="mt-0.5 text-muted-foreground">
                        {row.verification_note || "Duplicate or exception flagged"} · {row.institution || row.school || "—"}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => resolveException(row)}>
                      Confirm unique &amp; clear flag
                    </Button>
                    {canDeleteDup && (
                      <Button size="sm" variant="destructive" onClick={() => handleDiscardDuplicate(row)}>
                        <Trash2 className="mr-1 h-3.5 w-3.5" /> Discard duplicate
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="missing" className="space-y-2.5">
            {dataQuality.missingFields.length === 0 ? (
              <p className="py-4 text-sm text-emerald-700">All student records have phone, DOB, institution and block populated.</p>
            ) : (
              dataQuality.missingFields.map((row) => (
                <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-xs">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div>
                      <p className="font-semibold">{row.full_name} · {row.student_ref}</p>
                      <p className="text-muted-foreground">
                        Missing:{" "}
                        {[
                          !row.phone?.trim() && "Phone",
                          !row.date_of_birth?.trim() && "Date of birth",
                          !(row.institution || row.school)?.trim() && "Institution",
                          !row.block?.trim() && "Block",
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => resolveException(row)}>Send to queue</Button>
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="incorrect" className="space-y-2.5">
            {dataQuality.incorrectEntries.length === 0 ? (
              <p className="py-4 text-sm text-emerald-700">All emails and phone numbers pass format validation checks.</p>
            ) : (
              dataQuality.incorrectEntries.map((row) => (
                <div key={row.id} className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs">
                  <p className="font-semibold">{row.full_name} · {row.student_ref}</p>
                  <p className="mt-0.5 text-muted-foreground">Email: {row.email} · Phone: {row.phone || "—"}</p>
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="corrections">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="py-2">Date</th>
                    <th>Student Ref</th>
                    <th>Field</th>
                    <th>Change</th>
                    <th>Reason</th>
                    <th>Performed By</th>
                  </tr>
                </thead>
                <tbody>
                  {dataQuality.corrections.map((c: any) => (
                    <tr key={c.id} className="border-b last:border-0">
                      <td className="py-2 text-muted-foreground">{formatDateTime(c.at)}</td>
                      <td className="font-mono">{c.student_ref}</td>
                      <td className="font-medium">{c.field_label}</td>
                      <td>{c.previous} → <strong>{c.next}</strong></td>
                      <td className="text-muted-foreground">{c.reason}</td>
                      <td>{c.by}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </SectionCard>

      {/* Batch History with Failed Records Download */}
      <SectionCard title={`Bulk upload import history (${batches.length})`} description="Download failed or flagged records from any previous import batch">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-2.5">Batch ID</th>
                <th>File</th>
                <th>Total</th>
                <th>Imported</th>
                <th>Duplicates</th>
                <th>Failed</th>
                <th>Uploaded by</th>
                <th>Date</th>
                <th className="text-right">Failed rows</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id} className="border-b last:border-0">
                  <td className="py-2.5 font-mono">{b.batch_id}</td>
                  <td className="font-medium">{b.file_name}</td>
                  <td>{b.total}</td>
                  <td>{b.imported}</td>
                  <td>{b.duplicates}</td>
                  <td>{b.failed}</td>
                  <td>{b.uploaded_by}</td>
                  <td className="text-muted-foreground">{formatDate(b.uploaded_at, "d MMM yyyy")}</td>
                  <td className="text-right">
                    {(b.failed > 0 || b.duplicates > 0) ? (
                      <Button size="sm" variant="outline" onClick={() => downloadBatchErrors(b)}>
                        <Download className="mr-1 h-3 w-3" /> Failed CSV
                      </Button>
                    ) : (
                      <span className="text-muted-foreground">Clean</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
