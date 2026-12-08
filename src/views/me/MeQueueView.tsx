"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Eye, FileCheck2, FilePlus2, History, ShieldAlert, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useSearch } from "@/lib/router";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DISTRICTS, GRADES, STREAMS } from "@/lib/avenues";
import { SCHOOLS } from "@/lib/mockData";
import { registerStudentRecord, reviewStudentByME } from "@/lib/demoStoreOps";
import { useAuth } from "@/lib/AuthContext";
import { formatDateTime } from "@/lib/format";

const STATUS_LABEL: Record<string, string> = {
  submitted: "Submitted (Pending)",
  pending_verification: "Under review",
  verified: "Verified (Prog. Base)",
  returned: "Returned",
  exception: "Exception",
};

function computeAgeGroup(dob?: string) {
  if (!dob) return "unknown";
  const year = Number(String(dob).slice(0, 4));
  if (!Number.isFinite(year) || year < 1980) return "unknown";
  const age = 2026 - year;
  if (age <= 15) return "13_15";
  if (age <= 18) return "16_18";
  return "19_plus";
}

export default function MeQueueView() {
  const { students, counts, meAudit, search: globalSearch, refresh } = useMe();
  const { user } = useAuth();
  const searchParams = useSearch();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [blockFilter, setBlockFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState("all");
  const [ageGroupFilter, setAgeGroupFilter] = useState("all");
  const [duplicateFilter, setDuplicateFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState("registered_on");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selected, setSelected] = useState<any | null>(null);
  const [docName, setDocName] = useState("");
  const [docType, setDocType] = useState("School ID Card");
  const [previewDoc, setPreviewDoc] = useState(false);
  const [eligChecks, setEligChecks] = useState({ idMatch: true, schoolMatch: true, noDuplicate: true });
  const [reason, setReason] = useState("");
  const [newOpen, setNewOpen] = useState(false);

  const [draft, setDraft] = useState({
    full_name: "",
    email: "",
    phone: "",
    date_of_birth: "2008-06-12",
    gender: "female",
    school: SCHOOLS[0].name,
    district: DISTRICTS[0],
    block: SCHOOLS[0].block,
    grade: "Class XI",
    stream: "Science",
  });

  function openRecord(row: any) {
    setSelected(row);
    setDocName(row.id_document?.name || "");
    setDocType(row.id_document?.type || "School ID Card");
    setReason(row.verification_note || "");
    setPreviewDoc(false);
    setEligChecks({
      idMatch: true,
      schoolMatch: Boolean(row.school),
      noDuplicate: !row.duplicate_of && row.registration_status !== "exception",
    });
  }

  useEffect(() => {
    if (searchParams.student) {
      const target = students.find((s) => s.student_ref === searchParams.student || s.id === searchParams.student);
      if (target) openRecord(target);
    }
  }, [searchParams.student, students]);

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const districts = [...new Set(students.map((s) => s.district).filter(Boolean))].sort();
  const blocks = [...new Set(students.map((s) => s.block).filter(Boolean))].sort();
  const schools = [...new Set(students.map((s) => s.school).filter(Boolean))].sort();
  const grades = [...new Set(students.map((s) => s.grade).filter(Boolean))].sort();

  const emailCountMap = useMemo(() => {
    return students.reduce((acc: Record<string, number>, row: any) => {
      const e = String(row.email || "").toLowerCase();
      if (e) acc[e] = (acc[e] || 0) + 1;
      return acc;
    }, {});
  }, [students]);

  const visible = useMemo(() => {
    return [...students]
      .filter((row) => {
        const regDate = String(row.registered_on || "").slice(0, 10);
        const isDup = Boolean(row.duplicate_of) || emailCountMap[String(row.email || "").toLowerCase()] > 1 || row.registration_status === "exception";
        const ageGrp = computeAgeGroup(row.date_of_birth);
        const text = `${row.full_name} ${row.student_ref} ${row.id} ${row.school} ${row.district} ${row.block} ${row.email} ${row.phone || ""}`.toLowerCase();

        const qOk = !effectiveQuery || text.includes(effectiveQuery);
        const sOk = statusFilter === "all" || row.registration_status === statusFilter;
        const dOk = districtFilter === "all" || row.district === districtFilter;
        const bOk = blockFilter === "all" || row.block === blockFilter;
        const scOk = schoolFilter === "all" || row.school === schoolFilter;
        const gOk = gradeFilter === "all" || row.grade === gradeFilter;
        const genOk = genderFilter === "all" || String(row.gender || "").toLowerCase() === genderFilter;
        const ageOk = ageGroupFilter === "all" || ageGrp === ageGroupFilter;
        const dupOk = duplicateFilter === "all" || (duplicateFilter === "duplicate" ? isDup : !isDup);
        const fromOk = !dateFrom || regDate >= dateFrom;
        const toOk = !dateTo || regDate <= dateTo;

        return qOk && sOk && dOk && bOk && scOk && gOk && genOk && ageOk && dupOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = sortDir === "asc" ? 1 : -1;
        if (sortBy === "full_name") return String(a.full_name).localeCompare(String(b.full_name)) * factor;
        if (sortBy === "student_ref") return String(a.student_ref).localeCompare(String(b.student_ref)) * factor;
        if (sortBy === "status") return String(a.registration_status).localeCompare(String(b.registration_status)) * factor;
        return String(a.registered_on || "").localeCompare(String(b.registered_on || "")) * factor;
      });
  }, [
    students,
    effectiveQuery,
    statusFilter,
    districtFilter,
    blockFilter,
    schoolFilter,
    gradeFilter,
    genderFilter,
    ageGroupFilter,
    duplicateFilter,
    dateFrom,
    dateTo,
    sortBy,
    sortDir,
    emailCountMap,
  ]);

  const paged = visible.slice((page - 1) * pageSize, page * pageSize);
  const studentHistory = useMemo(
    () => (selected ? meAudit.filter((m) => m.student_ref === selected.student_ref) : []),
    [meAudit, selected],
  );

  function clearAllFilters() {
    setQuery("");
    setStatusFilter("all");
    setDistrictFilter("all");
    setBlockFilter("all");
    setSchoolFilter("all");
    setGradeFilter("all");
    setGenderFilter("all");
    setAgeGroupFilter("all");
    setDuplicateFilter("all");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  function handleDecision(decision: "verified" | "pending_verification" | "returned" | "exception") {
    if (!selected) return;
    if (decision === "verified") {
      if (!docName.trim()) {
        toast.error("Upload or attach the student's identification document before verifying.");
        return;
      }
      if (!eligChecks.idMatch || !eligChecks.schoolMatch || !eligChecks.noDuplicate) {
        toast.error("Confirm all 3 eligibility checks before verifying into Programme Base.");
        return;
      }
    }
    if ((decision === "returned" || decision === "exception") && !reason.trim()) {
      toast.error("Please add mandatory remarks explaining the correction or exception.");
      return;
    }
    reviewStudentByME({
      studentId: selected.id,
      decision,
      documentName: docName.trim() || undefined,
      documentType: docType,
      reason: reason.trim(),
      reviewerName: (user as { full_name?: string })?.full_name || "M&E Coordinator",
    });
    refresh();
    setSelected(null);
    toast.success(
      decision === "verified"
        ? "Verified! Student added to Programme Base."
        : decision === "returned"
          ? "Record returned to student for correction."
          : decision === "exception"
            ? "Exception flagged on record."
            : "Marked under M&E review.",
    );
  }

  function handleRegisterOnBehalf(e: React.FormEvent) {
    e.preventDefault();
    const created = registerStudentRecord({
      ...draft,
      registeredBy: "me",
      actorName: (user as { full_name?: string })?.full_name || "M&E Coordinator",
    });
    refresh();
    setNewOpen(false);
    setDraft({
      full_name: "",
      email: "",
      phone: "",
      date_of_birth: "2008-06-12",
      gender: "female",
      school: SCHOOLS[0].name,
      district: DISTRICTS[0],
      block: SCHOOLS[0].block,
      grade: "Class XI",
      stream: "Science",
    });
    toast.success(`Registered ${created.full_name} (${created.student_ref}) into Registration Base.`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="M&E · Registration queue & ID verification"
        title="Student registrations & verification"
        description={`Registration Base: ${counts.registrationBase} submitted · Programme Base: ${counts.programmeBase} M&E verified. Only M&E uploads & previews student ID proofs.`}
        actions={
          <Button onClick={() => setNewOpen(true)}>
            <UserPlus className="mr-1.5 h-4 w-4" /> Register student on behalf
          </Button>
        }
      />

      <Card>
        <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Verification queue ({visible.length})</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Filter by District, Block, Institution, Class, Gender, Age, Date range or Duplicate status.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge variant="outline">Pending: {counts.pending}</Badge>
            <Badge variant="default">Verified: {counts.programmeBase}</Badge>
            <Badge variant="destructive">Returned/Exceptions: {counts.returned + counts.exceptions}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <FilterBar
            searchValue={query}
            onSearchChange={(v) => { setQuery(v); setPage(1); }}
            searchPlaceholder="Search name, reg ref, student ID, phone or email…"
            selects={[
              {
                key: "status",
                label: "Verification Status",
                value: statusFilter,
                onChange: (v) => { setStatusFilter(v); setPage(1); },
                options: Object.entries(STATUS_LABEL).map(([k, label]) => ({ value: k, label })),
              },
              {
                key: "district",
                label: "District",
                value: districtFilter,
                onChange: (v) => { setDistrictFilter(v); setPage(1); },
                options: districts.map((d) => ({ value: d, label: d })),
              },
              {
                key: "block",
                label: "Block",
                value: blockFilter,
                onChange: (v) => { setBlockFilter(v); setPage(1); },
                options: blocks.map((b) => ({ value: b, label: b })),
              },
              {
                key: "school",
                label: "Institution",
                value: schoolFilter,
                onChange: (v) => { setSchoolFilter(v); setPage(1); },
                options: schools.map((s) => ({ value: s, label: s })),
              },
              {
                key: "grade",
                label: "Class",
                value: gradeFilter,
                onChange: (v) => { setGradeFilter(v); setPage(1); },
                options: grades.map((g) => ({ value: g, label: g })),
              },
              {
                key: "gender",
                label: "Gender",
                value: genderFilter,
                onChange: (v) => { setGenderFilter(v); setPage(1); },
                options: [
                  { value: "female", label: "Female" },
                  { value: "male", label: "Male" },
                  { value: "other", label: "Other" },
                ],
              },
              {
                key: "age",
                label: "Age Group",
                value: ageGroupFilter,
                onChange: (v) => { setAgeGroupFilter(v); setPage(1); },
                options: [
                  { value: "13_15", label: "13–15 years" },
                  { value: "16_18", label: "16–18 years" },
                  { value: "19_plus", label: "19+ years" },
                ],
              },
              {
                key: "duplicate",
                label: "Duplicate Status",
                value: duplicateFilter,
                onChange: (v) => { setDuplicateFilter(v); setPage(1); },
                options: [
                  { value: "duplicate", label: "Flagged / Duplicate" },
                  { value: "unique", label: "Unique Record" },
                ],
              },
            ]}
            dateRange={{
              from: dateFrom,
              to: dateTo,
              onFromChange: (v) => { setDateFrom(v); setPage(1); },
              onToChange: (v) => { setDateTo(v); setPage(1); },
              label: "Reg. date:",
            }}
            sort={{
              value: sortBy,
              dir: sortDir,
              options: [
                { value: "registered_on", label: "Registration date" },
                { value: "full_name", label: "Student name" },
                { value: "student_ref", label: "Reg reference" },
                { value: "status", label: "Status" },
              ],
              onChange: setSortBy,
              onToggleDir: () => setSortDir((d) => (d === "asc" ? "desc" : "asc")),
            }}
            onClearAll={clearAllFilters}
            filteredCount={visible.length}
            totalCount={students.length}
          />

          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-3">Student</th>
                  <th>Institution &amp; Block</th>
                  <th>Class · Gender</th>
                  <th>Registered</th>
                  <th>ID Document (M&amp;E)</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((row) => (
                  <tr key={row.id} className="border-b last:border-0">
                    <td className="py-3">
                      <p className="font-medium">{row.full_name}</p>
                      <p className="text-xs text-muted-foreground">{row.student_ref} · {row.email}</p>
                    </td>
                    <td>
                      <p className="text-xs font-medium">{row.school}</p>
                      <p className="text-xs text-muted-foreground">{row.district} · {row.block}</p>
                    </td>
                    <td className="text-xs capitalize">{row.grade} · {row.gender || "—"}</td>
                    <td className="text-xs text-muted-foreground">{row.registered_on || "—"}</td>
                    <td className="text-xs">
                      {row.id_document ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <FileCheck2 className="h-3.5 w-3.5" /> {row.id_document.type}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Not uploaded</span>
                      )}
                    </td>
                    <td>
                      <Badge
                        variant={
                          row.registration_status === "verified"
                            ? "default"
                            : row.registration_status === "returned" || row.registration_status === "exception"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {STATUS_LABEL[row.registration_status] || row.registration_status}
                      </Badge>
                    </td>
                    <td className="text-right">
                      <Button size="sm" variant="outline" onClick={() => openRecord(row)}>
                        Review &amp; verify
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {paged.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">No registrations match your active filters.</p>
            )}
          </div>

          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={visible.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </CardContent>
      </Card>

      {/* Review, Preview ID Document, Eligibility & History Dialog */}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Review student record &amp; verify eligibility</DialogTitle>
            <DialogDescription>
              {selected?.full_name} · {selected?.student_ref} · ID: {selected?.id}
            </DialogDescription>
          </DialogHeader>

          {selected && (
            <div className="space-y-4">
              <div className="grid gap-2 rounded-xl bg-secondary/40 p-4 text-xs sm:grid-cols-3">
                <p><span className="text-muted-foreground">Institution</span><br /><strong>{selected.school}</strong></p>
                <p><span className="text-muted-foreground">District / Block</span><br /><strong>{selected.district} · {selected.block}</strong></p>
                <p><span className="text-muted-foreground">Class / Stream</span><br /><strong>{selected.grade} · {selected.stream || "General"}</strong></p>
                <p><span className="text-muted-foreground">DOB / Gender</span><br /><strong className="capitalize">{selected.date_of_birth} · {selected.gender || "—"}</strong></p>
                <p><span className="text-muted-foreground">Phone / Email</span><br /><strong>{selected.phone || "—"} · {selected.email}</strong></p>
                <p><span className="text-muted-foreground">Current Base</span><br /><strong>{selected.registration_status === "verified" ? "Programme Base" : "Registration Base only"}</strong></p>
              </div>

              {/* Upload & Preview Document */}
              <div className="space-y-2.5 rounded-xl border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="me-id-doc" className="text-xs font-semibold">
                    Student ID proof (M&amp;E upload &amp; preview only)
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setDocName(`${selected.student_ref.toLowerCase()}-school-id.pdf`)}
                    >
                      <FilePlus2 className="mr-1.5 h-3.5 w-3.5" /> Attach sample School ID
                    </Button>
                    {docName && (
                      <Button type="button" size="sm" variant="secondary" onClick={() => setPreviewDoc((p) => !p)}>
                        <Eye className="mr-1.5 h-3.5 w-3.5" /> {previewDoc ? "Hide preview" : "Preview document"}
                      </Button>
                    )}
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <select
                    aria-label="Identification document type"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="h-10 rounded-md border border-input bg-background px-3 text-xs"
                  >
                    <option value="School ID Card">School ID Card</option>
                    <option value="Aadhaar / Govt ID">Aadhaar / Govt ID</option>
                    <option value="Birth Certificate">Birth Certificate</option>
                    <option value="Institution Bonafide Letter">Institution Bonafide Letter</option>
                  </select>
                  <Input
                    id="me-id-doc"
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setDocName(e.target.files?.[0]?.name || "")}
                  />
                </div>
                {docName && (
                  <p className="flex items-center gap-1.5 text-xs text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Attached: {docName} ({docType})
                  </p>
                )}

                {previewDoc && docName && (
                  <div className="rounded-xl border border-primary/30 bg-card p-4 text-xs shadow-sm">
                    <div className="flex items-center justify-between border-b border-border pb-2">
                      <span className="font-semibold text-primary">Document Preview · {docType}</span>
                      <Badge variant="outline" className="font-mono text-[10px]">{docName}</Badge>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <div>
                        <p className="text-[10px] uppercase text-muted-foreground">Student Name</p>
                        <p className="font-semibold">{selected.full_name}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-muted-foreground">Reference / DOB</p>
                        <p className="font-semibold">{selected.student_ref} · {selected.date_of_birth}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-muted-foreground">Institution Verified On</p>
                        <p>{selected.school}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-muted-foreground">Verification Authority</p>
                        <p>M&amp;E Cell · {selected.district}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Eligibility Checklist */}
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
                  <span>Institution enrolment ({selected.school}) and class ({selected.grade}) confirmed eligible</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={eligChecks.noDuplicate}
                    onChange={(e) => setEligChecks((p) => ({ ...p, noDuplicate: e.target.checked }))}
                  />
                  <span>No unresolved duplicate registration exists in Registration Base</span>
                </label>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="me-reason">Verification remarks (mandatory when returning or flagging exception)</Label>
                <Textarea
                  id="me-reason"
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Required when returning for correction or flagging an exception"
                />
              </div>

              {/* Per-Student Verification History */}
              <div className="rounded-xl border bg-secondary/20 p-3.5 text-xs">
                <p className="flex items-center gap-1.5 font-semibold">
                  <History className="h-3.5 w-3.5 text-primary" /> Record verification history ({studentHistory.length})
                </p>
                {studentHistory.length === 0 ? (
                  <p className="mt-1 text-muted-foreground">Registered on {selected.registered_on} — no prior M&amp;E review actions.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {studentHistory.map((h) => (
                      <li key={h.id} className="rounded-md bg-card px-2.5 py-1.5">
                        <span className="font-semibold">{h.action}</span> · {h.by} ({formatDateTime(h.at)}) — {h.detail}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="flex-wrap gap-2">
            <Button variant="outline" onClick={() => handleDecision("pending_verification")}>
              Mark under review
            </Button>
            <Button variant="outline" onClick={() => handleDecision("exception")}>
              <ShieldAlert className="mr-1.5 h-3.5 w-3.5" /> Flag exception
            </Button>
            <Button variant="outline" onClick={() => handleDecision("returned")}>
              Return for correction
            </Button>
            <Button onClick={() => handleDecision("verified")}>
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Verify &amp; add to Programme Base
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Register Student on Behalf Modal */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Register student on their behalf</DialogTitle>
            <DialogDescription>
              Assisted registration by M&amp;E. Adds the student to the Registration Base pending ID verification.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRegisterOnBehalf} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="mb-name">Full name</Label>
              <Input id="mb-name" required value={draft.full_name} onChange={(e) => setDraft({ ...draft, full_name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="mb-email">Email</Label>
              <Input id="mb-email" type="email" required value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="mb-phone">Phone</Label>
              <Input id="mb-phone" required value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="mb-dob">Date of birth</Label>
              <Input id="mb-dob" type="date" required value={draft.date_of_birth} onChange={(e) => setDraft({ ...draft, date_of_birth: e.target.value })} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="mb-school">Institution</Label>
              <select
                id="mb-school"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={draft.school}
                onChange={(e) => {
                  const found = SCHOOLS.find((s) => s.name === e.target.value);
                  setDraft({ ...draft, school: e.target.value, district: found?.district || draft.district, block: found?.block || draft.block });
                }}
              >
                {SCHOOLS.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="mb-grade">Class</Label>
              <select id="mb-grade" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={draft.grade} onChange={(e) => setDraft({ ...draft, grade: e.target.value })}>
                {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="mb-stream">Stream</Label>
              <select id="mb-stream" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={draft.stream} onChange={(e) => setDraft({ ...draft, stream: e.target.value })}>
                {STREAMS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <DialogFooter className="sm:col-span-2">
              <Button type="submit">Add to Registration Base</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
