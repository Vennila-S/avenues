"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, usePathname } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  FilePlus2,
  History,
  Pencil,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Link, useNavigate } from "@/lib/router";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { STREAMS } from "@/lib/avenues";
import { SCHOOLS } from "@/lib/mockData";
import { reviewStudentByME, updateStudentByME } from "@/lib/demoStoreOps";
import { softArchiveStudent } from "@/lib/admin-fns";
import { REGISTRATION_LABEL } from "@/lib/studentFields";
import { hasRbacPermission } from "@/lib/rbac";
import { workspaceOf } from "@/lib/workspaces";
import { useAuth } from "@/lib/AuthContext";
import { formatDateTime } from "@/lib/format";

const STATUS_LABEL: Record<string, string> = {
  ...REGISTRATION_LABEL,
  submitted: "Submitted (Pending)",
  verified: "Verified (Prog. Base)",
  returned: "Returned",
};

export default function MeStudentReviewView() {
  const params = useParams<{ studentRef: string }>();
  const studentRef = decodeURIComponent(String(params?.studentRef || ""));
  const pathname = usePathname() || "";
  const queueHome = pathname.startsWith("/admin") ? "/admin/verify" : "/me/queue";
  const navigate = useNavigate();
  const { students, meAudit, masterData, refresh } = useMe();
  const { user } = useAuth();
  const role = workspaceOf(user);
  const canVerify = hasRbacPermission(role, "me_verification", "approve");
  const canEditDetails = hasRbacPermission(role, "student_records_correct", "edit");
  const canArchive = hasRbacPermission(role, "student_records_delete", "delete");

  const selected = useMemo(
    () => students.find((s) => s.id === studentRef || s.student_ref === studentRef) || null,
    [students, studentRef],
  );

  const [docName, setDocName] = useState("");
  const [docType, setDocType] = useState("School ID Card");
  const [replaceDocId, setReplaceDocId] = useState("");
  const [previewDoc, setPreviewDoc] = useState<any | null>(null);
  const [eligChecks, setEligChecks] = useState({ idMatch: true, schoolMatch: true, noDuplicate: true });
  const [reason, setReason] = useState("");
  const [editReason, setEditReason] = useState("");
  const [editForm, setEditForm] = useState({
    full_name: "",
    phone: "",
    date_of_birth: "",
    gender: "female",
    school: "",
    grade: "",
    stream: "",
  });

  useEffect(() => {
    if (!selected) return;
    setDocName(selected.id_document?.name || "");
    setDocType(selected.id_document?.type || "School ID Card");
    setReason(selected.verification_note || "");
    setReplaceDocId("");
    setPreviewDoc(null);
    setEditForm({
      full_name: selected.full_name || "",
      phone: selected.phone || "",
      date_of_birth: selected.date_of_birth || "",
      gender: selected.gender || "female",
      school: selected.institution || selected.school || "",
      grade: selected.grade || "",
      stream: selected.stream || "",
    });
  }, [selected?.id, selected?.updated_date]);

  const activeSchools = (masterData?.institutions || []).filter((i: any) => i.active !== false);
  const schoolOptions = activeSchools.length ? activeSchools : SCHOOLS;
  const classOptions = (masterData?.classes || []).length ? masterData.classes : ["Class IX", "Class X", "Class XI", "Class XII"];

  const studentHistory = useMemo(
    () => (meAudit || []).filter((h: any) => h.student_ref === selected?.student_ref).slice(0, 12),
    [meAudit, selected?.student_ref],
  );

  const hasDocs =
    Boolean(docName.trim()) ||
    Boolean(selected?.id_document?.name) ||
    (Array.isArray(selected?.documents) && selected.documents.length > 0);

  function handleDecision(decision: "verified" | "pending_verification" | "returned" | "rejected" | "exception") {
    if (!selected) return;
    if (!canVerify) {
      toast.error("Verification action is disabled for M&E in Super Admin RBAC Permissions.");
      return;
    }
    if (decision === "verified") {
      if (!hasDocs) {
        toast.error("Upload the student's ID document before verifying into Programme Base.");
        return;
      }
      if (!eligChecks.idMatch || !eligChecks.schoolMatch || !eligChecks.noDuplicate) {
        toast.error("Confirm all 3 eligibility checks before verifying into Programme Base.");
        return;
      }
    }
    if ((decision === "returned" || decision === "rejected" || decision === "exception") && !reason.trim()) {
      toast.error("Please add mandatory remarks explaining the return, rejection or exception.");
      return;
    }
    try {
      const updated = reviewStudentByME({
        studentId: selected.id,
        decision,
        documentName: docName.trim() || undefined,
        documentType: docType,
        replaceDocId: replaceDocId || undefined,
        reason: reason.trim(),
        reviewerName: (user as { full_name?: string })?.full_name || "M&E Coordinator",
      });
      refresh();
      toast.success(
        decision === "verified"
          ? `Verified! ${updated.full_name} moved to Programme Base · Code ${updated.test_code || "—"} issued.`
          : decision === "returned"
            ? "Record returned to student for correction."
            : decision === "rejected"
              ? "Registration permanently rejected with remarks."
              : decision === "exception"
                ? "Exception flagged on record."
                : "Marked under M&E review.",
      );
      if (decision === "verified") navigate({ to: queueHome });
    } catch (err: any) {
      toast.error(err?.message || "Could not update verification status.");
    }
  }

  function handleAttachAdditionalDoc() {
    if (!selected || !docName.trim()) {
      toast.error("Choose or attach a document filename first.");
      return;
    }
    try {
      reviewStudentByME({
        studentId: selected.id,
        decision: selected.registration_status || "pending_verification",
        documentName: docName.trim(),
        documentType: docType,
        replaceDocId: replaceDocId || undefined,
        reason: replaceDocId ? `Replaced document (${docType})` : `Attached additional ${docType}`,
        reviewerName: (user as { full_name?: string })?.full_name || "M&E Coordinator",
      });
      setReplaceDocId("");
      refresh();
      toast.success(replaceDocId ? "Replaced student document" : "Document uploaded to student record");
    } catch (err: any) {
      toast.error(err?.message || "Could not attach document.");
    }
  }

  function handleSaveStudentEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    if (!canEditDetails) {
      toast.error("Editing student details is disabled for M&E in Super Admin RBAC Permissions.");
      return;
    }
    if (!editReason.trim()) {
      toast.error("Enter a brief reason for updating student details.");
      return;
    }
    updateStudentByME({
      studentId: selected.id,
      patch: editForm,
      reason: editReason.trim(),
      actorName: (user as { full_name?: string })?.full_name || "M&E Coordinator",
    });
    setEditReason("");
    refresh();
    toast.success("Student registration details updated & logged in history.");
  }

  async function handleArchive() {
    if (!selected || !canArchive) return;
    if (!window.confirm("Archive student. Hidden from lists; can restore from the queue.")) return;
    try {
      await softArchiveStudent({ data: { studentId: selected.id } });
      refresh();
      toast.success("Student archived.");
      navigate({ to: queueHome });
    } catch (err: any) {
      toast.error(err?.message || "Could not archive student.");
    }
  }

  if (!selected) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to={queueHome}>
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back to queue
          </Link>
        </Button>
        <p className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">
          Student record not found for <span className="font-mono">{studentRef || "—"}</span>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="M&E · Full-page review"
        title={selected.full_name}
        description={`${selected.student_ref} · ${STATUS_LABEL[selected.registration_status] || selected.registration_status} · ${
          selected.registration_status === "verified" ? "Programme Base" : "Registration Base"
        }`}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to={queueHome}>
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back to queue
            </Link>
          </Button>
        }
      />

      <div className="avenues-surface overflow-hidden">
        <div className="avenues-inset-canvas p-4 sm:p-5">
          <Tabs defaultValue="verify" className="space-y-4">
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="verify">Verification &amp; Documents</TabsTrigger>
              <TabsTrigger value="edit" disabled={!canEditDetails}>
                <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit Student Details
              </TabsTrigger>
            </TabsList>

            <TabsContent value="verify" className="space-y-4">
              <div className="grid gap-2 rounded-xl bg-secondary/40 p-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
                <p>
                  <span className="text-muted-foreground">Institution</span>
                  <br />
                  <strong>{selected.institution || selected.school}</strong>
                </p>
                <p>
                  <span className="text-muted-foreground">District / Block</span>
                  <br />
                  <strong>
                    {selected.district} · {selected.block}
                  </strong>
                </p>
                <p>
                  <span className="text-muted-foreground">Class / Stream</span>
                  <br />
                  <strong>
                    {selected.grade} · {selected.stream || "General"}
                  </strong>
                </p>
                <p>
                  <span className="text-muted-foreground">DOB / Gender</span>
                  <br />
                  <strong className="capitalize">
                    {selected.date_of_birth} · {selected.gender || "—"}
                  </strong>
                </p>
                <p>
                  <span className="text-muted-foreground">Phone / Email</span>
                  <br />
                  <strong>
                    {selected.phone || "—"} · {selected.email}
                  </strong>
                </p>
                <p>
                  <span className="text-muted-foreground">Assessment Code</span>
                  <br />
                  <strong className="font-mono text-primary">{selected.test_code || "Issued upon verification"}</strong>
                </p>
              </div>

              <div className="space-y-3 rounded-xl border p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="me-id-doc" className="text-xs font-semibold">
                    Student ID documents (upload one-by-one — required before Programme Base)
                  </Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setDocName(`${selected.student_ref.toLowerCase()}-${docType.toLowerCase().replace(/\W+/g, "-")}.pdf`)
                    }
                  >
                    <FilePlus2 className="mr-1.5 h-3.5 w-3.5" /> Attach sample file
                  </Button>
                </div>

                <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <select
                    aria-label="Identification document type"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
                  >
                    <option value="School ID Card">School ID Card</option>
                    <option value="Aadhaar / Govt ID">Aadhaar / Govt ID</option>
                    <option value="Birth Certificate">Birth Certificate</option>
                    <option value="Institution Bonafide Letter">Institution Bonafide Letter</option>
                    <option value="Student Photo">Student Photo</option>
                  </select>
                  <Input
                    id="me-id-doc"
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setDocName(e.target.files?.[0]?.name || "")}
                    className="h-9"
                  />
                  <Button type="button" size="sm" variant="secondary" onClick={handleAttachAdditionalDoc}>
                    {replaceDocId ? "Replace selected" : "Upload doc"}
                  </Button>
                </div>

                {!hasDocs ? (
                  <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-950">
                    No ID document on file. Bulk-registered students stay in Registration Base until you upload a document here,
                    then verify.
                  </p>
                ) : null}

                {(selected.documents?.length > 0 || selected.id_document) && (
                  <div className="space-y-1.5 border-t border-border/60 pt-2.5">
                    <p className="font-semibold text-muted-foreground">
                      Uploaded documents ({selected.documents?.length || 1})
                    </p>
                    {(selected.documents?.length ? selected.documents : [selected.id_document]).map((doc: any, i: number) => (
                      <div
                        key={doc.id || i}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-secondary/30 px-2.5 py-1.5"
                      >
                        <div>
                          <span className="font-semibold">{doc.type}:</span> <span className="font-mono">{doc.name}</span>
                          <span className="ml-2 text-muted-foreground">
                            by {doc.uploaded_by} · {doc.uploaded_at}
                          </span>
                        </div>
                        <div className="flex gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-xs"
                            onClick={() => setPreviewDoc(previewDoc?.name === doc.name ? null : doc)}
                          >
                            <Eye className="mr-1 h-3 w-3" /> Preview
                          </Button>
                          {doc.id && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-xs"
                              onClick={() => {
                                setReplaceDocId(doc.id);
                                setDocType(doc.type);
                                toast.info(`Select a new file above to replace ${doc.name}`);
                              }}
                            >
                              <RefreshCw className="mr-1 h-3 w-3" /> Replace
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {previewDoc && (
                  <div className="rounded-xl border border-primary/30 bg-card p-4 shadow-sm">
                    <div className="flex items-center justify-between border-b border-border pb-2">
                      <span className="font-semibold text-primary">Document Preview · {previewDoc.type}</span>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {previewDoc.name}
                      </Badge>
                    </div>
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                      <p>
                        <span className="text-muted-foreground">Student:</span>{" "}
                        <strong>
                          {selected.full_name} ({selected.student_ref})
                        </strong>
                      </p>
                      <p>
                        <span className="text-muted-foreground">DOB:</span> <strong>{selected.date_of_birth}</strong>
                      </p>
                      <p>
                        <span className="text-muted-foreground">Institution:</span> {selected.institution || selected.school}
                      </p>
                      <p>
                        <span className="text-muted-foreground">Uploaded:</span> {previewDoc.uploaded_by} · {previewDoc.uploaded_at}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2 rounded-xl border p-4 text-xs">
                <p className="font-semibold">Eligibility verification checklist</p>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={eligChecks.idMatch}
                    onChange={(e) => setEligChecks((p) => ({ ...p, idMatch: e.target.checked }))}
                  />
                  <span>Student name and Date of Birth match attached identification document</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={eligChecks.schoolMatch}
                    onChange={(e) => setEligChecks((p) => ({ ...p, schoolMatch: e.target.checked }))}
                  />
                  <span>
                    Institution ({selected.institution || selected.school}) and class ({selected.grade}) confirmed eligible
                  </span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={eligChecks.noDuplicate}
                    onChange={(e) => setEligChecks((p) => ({ ...p, noDuplicate: e.target.checked }))}
                  />
                  <span>No unresolved duplicate registration exists</span>
                </label>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="me-reason">Verification remarks (mandatory for return, rejection or exception)</Label>
                <Textarea
                  id="me-reason"
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Specify what needs correction if returning, or rejection reason"
                />
              </div>

              <div className="rounded-xl border bg-secondary/20 p-3.5 text-xs">
                <p className="flex items-center gap-1.5 font-semibold">
                  <History className="h-3.5 w-3.5 text-primary" /> Record verification history ({studentHistory.length})
                </p>
                {studentHistory.length === 0 ? (
                  <p className="mt-1 text-muted-foreground">
                    Registered on {selected.registered_on} — no prior M&amp;E review actions.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {studentHistory.map((h: any) => (
                      <li key={h.id} className="rounded-md bg-card px-2.5 py-1.5">
                        <span className="font-semibold">{h.action}</span> · {h.by} ({formatDateTime(h.at)}) — {h.detail}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => handleDecision("pending_verification")}>
                  Under review
                </Button>
                <Button variant="outline" onClick={() => handleDecision("exception")}>
                  <ShieldAlert className="mr-1 h-3.5 w-3.5" /> Exception
                </Button>
                <Button variant="outline" onClick={() => handleDecision("returned")}>
                  Return for correction
                </Button>
                <Button variant="destructive" onClick={() => handleDecision("rejected")}>
                  <XCircle className="mr-1 h-3.5 w-3.5" /> Reject
                </Button>
                <Button onClick={() => handleDecision("verified")} disabled={!hasDocs}>
                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Verify &amp; issue code
                </Button>
                {canArchive ? (
                  <Button variant="outline" onClick={handleArchive}>
                    Archive student
                  </Button>
                ) : null}
              </div>
            </TabsContent>

            <TabsContent value="edit">
              <form onSubmit={handleSaveStudentEdit} className="grid gap-3 text-xs sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="me-ed-name">Full name</Label>
                  <Input
                    id="me-ed-name"
                    required
                    value={editForm.full_name}
                    onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="me-ed-phone">Phone</Label>
                  <Input
                    id="me-ed-phone"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="me-ed-dob">Date of birth</Label>
                  <Input
                    id="me-ed-dob"
                    type="date"
                    value={editForm.date_of_birth}
                    onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="me-ed-gender">Gender</Label>
                  <select
                    id="me-ed-gender"
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs"
                    value={editForm.gender}
                    onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="me-ed-school">Institution</Label>
                  <select
                    id="me-ed-school"
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs"
                    value={editForm.school}
                    onChange={(e) => setEditForm({ ...editForm, school: e.target.value })}
                  >
                    {schoolOptions.map((s: any) => (
                      <option key={s.name} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="me-ed-grade">Class</Label>
                  <select
                    id="me-ed-grade"
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs"
                    value={editForm.grade}
                    onChange={(e) => setEditForm({ ...editForm, grade: e.target.value })}
                  >
                    {classOptions.map((g: string) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="me-ed-stream">Stream</Label>
                  <select
                    id="me-ed-stream"
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs"
                    value={editForm.stream}
                    onChange={(e) => setEditForm({ ...editForm, stream: e.target.value })}
                  >
                    {STREAMS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="me-ed-reason">Correction reason (logged in audit history)</Label>
                  <Input
                    id="me-ed-reason"
                    required
                    placeholder="e.g. Updated spelling per school bonafide letter"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit">Save M&amp;E student correction</Button>
                </div>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
