"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Download, Eye, FileCheck2, FilePlus2, FileSpreadsheet, FileText, FileUp, History, Pencil, RefreshCw, ShieldAlert, UserPlus, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Link, useSearch } from "@/lib/router";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { DISTRICTS, GRADES, STREAMS } from "@/lib/avenues";
import { SCHOOLS } from "@/lib/mockData";
import { registerStudentRecord, reviewStudentByME, updateStudentByME } from "@/lib/demoStoreOps";
import { softArchiveStudent, restoreArchivedStudent } from "@/lib/admin-fns";
import { AGE_BAND_LABEL, AGE_BANDS, ageGroupFromDob, REGISTRATION_LABEL } from "@/lib/studentFields";
import { hasRbacPermission } from "@/lib/rbac";
import { workspaceOf } from "@/lib/workspaces";
import { useAuth } from "@/lib/AuthContext";
import { formatDateTime } from "@/lib/format";
import { getMockStore } from "@/lib/mockData";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf, type ExportColumn } from "@/lib/reportExports";

const STATUS_LABEL: Record<string, string> = {
  ...REGISTRATION_LABEL,
  submitted: "Submitted (Pending)",
  verified: "Verified (Prog. Base)",
  returned: "Returned",
};

export default function MeQueueView() {
  const { students, counts, meAudit, masterData, search: globalSearch, refresh } = useMe();
  const { user } = useAuth();
  const searchParams = useSearch();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [blockFilter, setBlockFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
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
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [selected, setSelected] = useState<any | null>(null);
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

  const activeSchools = (masterData?.institutions || []).filter((i: any) => i.active !== false);
  const schoolOptions = activeSchools.length ? activeSchools : SCHOOLS;
  const activeDistricts = (masterData?.districts || []).filter((d: any) => d.active !== false).map((d: any) => d.name);
  const districtOptions = activeDistricts.length ? activeDistricts : DISTRICTS;
  const classOptions = (masterData?.classes || []).length ? masterData.classes : GRADES;

  const [newOpen, setNewOpen] = useState(false);
  const [draft, setDraft] = useState({
    full_name: "",
    email: "",
    phone: "",
    date_of_birth: "2008-06-12",
    gender: "female",
    school: schoolOptions[0]?.name || SCHOOLS[0].name,
    district: districtOptions[0] || DISTRICTS[0],
    block: schoolOptions[0]?.block || SCHOOLS[0].block,
    grade: classOptions[2] || "Class XI",
    stream: "Science",
    docName: "",
    docType: "School ID Card",
  });

  const role = workspaceOf(user);
  const canVerify = hasRbacPermission(role, "me_verification", "approve");
  const canEditDetails = hasRbacPermission(role, "student_records_correct", "edit");
  const canCreateStudent = hasRbacPermission(role, "student_records_create", "create");
  const canArchive = hasRbacPermission(role, "student_records_delete", "delete");
  const [showArchived, setShowArchived] = useState(false);

  function openRecord(row: any) {
    setSelected(row);
    setDocName(row.id_document?.name || "");
    setDocType(row.id_document?.type || "School ID Card");
    setReplaceDocId("");
    setReason(row.verification_note || "");
    setPreviewDoc(null);
    setEditReason("");
    setEditForm({
      full_name: row.full_name || "",
      phone: row.phone || "",
      date_of_birth: row.date_of_birth || "",
      gender: row.gender || "female",
      school: row.institution || row.school || "",
      grade: row.grade || "",
      stream: row.stream || "General",
    });
    setEligChecks({
      idMatch: true,
      schoolMatch: Boolean(row.institution || row.school),
      noDuplicate: !row.duplicate_of && row.registration_status !== "exception",
    });
  }

  async function handleArchiveSelected() {
    if (!selected || !canArchive) return;
    if (!window.confirm("Archive student. Hidden from lists; can restore.")) return;
    try {
      await softArchiveStudent({ data: { studentId: selected.id } });
      setSelected(null);
      refresh();
      toast.success(`Archived ${selected.student_ref}. Hidden from active lists.`);
    } catch (error: any) {
      toast.error(error?.message || "Could not archive student.");
    }
  }

  async function handleRestore(studentId: string, studentRef: string) {
    if (!canArchive) return;
    try {
      await restoreArchivedStudent({ data: { studentId } });
      refresh();
      toast.success(`Restored ${studentRef} to active lists.`);
    } catch (error: any) {
      toast.error(error?.message || "Could not restore student.");
    }
  }

  useEffect(() => {
    if (searchParams.student) {
      const target = students.find((s) => s.student_ref === searchParams.student || s.id === searchParams.student);
      if (target) openRecord(target);
    }
  }, [searchParams.student, students]);

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const archivedStudents = useMemo(
    () => (getMockStore().Student || []).filter((s: any) => s.archived),
    [students, showArchived],
  );
  const districts = [...new Set(students.map((s) => s.district).filter(Boolean))].sort();
  const blocks = [...new Set(students.map((s) => s.block).filter(Boolean))].sort();
  const schools = [...new Set(students.map((s: any) => s.institution || s.school).filter(Boolean))].sort();
  const categories = [...new Set(students.map((s) => s.institution_category).filter(Boolean))].sort();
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
        const dateVal = String(statusFilter === "verified" ? row.verified_on || row.registered_on : row.registered_on || "").slice(0, 10);
        const isDup = Boolean(row.duplicate_of) || emailCountMap[String(row.email || "").toLowerCase()] > 1 || row.registration_status === "exception";
        const ageGrp = ageGroupFromDob(row.date_of_birth);
        const institution = row.institution || row.school || "";
        const text = `${row.full_name} ${row.student_ref} ${row.id} ${institution} ${row.district} ${row.block} ${row.email} ${row.phone || ""}`.toLowerCase();

        const qOk = !effectiveQuery || text.includes(effectiveQuery);
        const sOk = statusFilter === "all" || row.registration_status === statusFilter;
        const dOk = districtFilter === "all" || row.district === districtFilter;
        const bOk = blockFilter === "all" || row.block === blockFilter;
        const scOk = schoolFilter === "all" || institution === schoolFilter;
        const cOk = categoryFilter === "all" || row.institution_category === categoryFilter;
        const gOk = gradeFilter === "all" || row.grade === gradeFilter;
        const genOk = genderFilter === "all" || String(row.gender || "").toLowerCase() === genderFilter;
        const ageOk = ageGroupFilter === "all" || ageGrp === ageGroupFilter;
        const dupOk = duplicateFilter === "all" || (duplicateFilter === "duplicate" ? isDup : !isDup);
        const fromOk = !dateFrom || dateVal >= dateFrom;
        const toOk = !dateTo || dateVal <= dateTo;

        return qOk && sOk && dOk && bOk && scOk && cOk && gOk && genOk && ageOk && dupOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = sortDir === "asc" ? 1 : -1;
        if (sortBy === "full_name") return String(a.full_name).localeCompare(String(b.full_name)) * factor;
        if (sortBy === "student_ref") return String(a.student_ref).localeCompare(String(b.student_ref)) * factor;
        if (sortBy === "status") return String(a.registration_status).localeCompare(String(b.registration_status)) * factor;
        if (sortBy === "verified_on") return String(a.verified_on || "").localeCompare(String(b.verified_on || "")) * factor;
        return String(a.registered_on || "").localeCompare(String(b.registered_on || "")) * factor;
      });
  }, [
    students,
    effectiveQuery,
    statusFilter,
    districtFilter,
    blockFilter,
    schoolFilter,
    categoryFilter,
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
  const allPagedSelected = paged.length > 0 && paged.every((r) => selectedIds.includes(r.id));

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
    setCategoryFilter("all");
    setGradeFilter("all");
    setGenderFilter("all");
    setAgeGroupFilter("all");
    setDuplicateFilter("all");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  function handleDecision(decision: "verified" | "pending_verification" | "returned" | "rejected" | "exception") {
    if (!selected) return;
    if (!canVerify) {
      toast.error("Verification action is disabled for M&E in Super Admin RBAC Permissions.");
      return;
    }
    if (decision === "verified") {
      if (!docName.trim() && !(selected.documents?.length || selected.id_document)) {
        toast.error("Upload or attach the student's identification document before verifying.");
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
    setSelected(null);
    toast.success(
      decision === "verified"
        ? `Verified! ${updated.full_name} added to Programme Base · Code ${updated.test_code} issued.`
        : decision === "returned"
          ? "Record returned to student for correction."
          : decision === "rejected"
            ? "Registration permanently rejected with remarks."
            : decision === "exception"
              ? "Exception flagged on record."
              : "Marked under M&E review.",
    );
  }

  function handleAttachAdditionalDoc() {
    if (!selected || !docName.trim()) {
      toast.error("Choose or attach a document filename first.");
      return;
    }
    const updated = reviewStudentByME({
      studentId: selected.id,
      decision: selected.registration_status || "pending_verification",
      documentName: docName.trim(),
      documentType: docType,
      replaceDocId: replaceDocId || undefined,
      reason: replaceDocId ? `Replaced document (${docType})` : `Attached additional ${docType}`,
      reviewerName: (user as { full_name?: string })?.full_name || "M&E Coordinator",
    });
    setSelected({ ...updated });
    setReplaceDocId("");
    refresh();
    toast.success(replaceDocId ? "Replaced student document" : "Document uploaded to student record");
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
    const updated = updateStudentByME({
      studentId: selected.id,
      patch: editForm,
      reason: editReason.trim(),
      actorName: (user as { full_name?: string })?.full_name || "M&E Coordinator",
    });
    setSelected({ ...updated });
    setEditReason("");
    refresh();
    toast.success("Student registration details updated & logged in history.");
  }

  function handleBulkReview(decision: "pending_verification" | "verified") {
    if (!canVerify) {
      toast.error("Verification action is disabled for M&E in Super Admin RBAC.");
      return;
    }
    let processed = 0;
    selectedIds.forEach((id) => {
      const stu = students.find((s) => s.id === id);
      if (!stu) return;
      if (decision === "verified" && !stu.id_document && !stu.documents?.length) return;
      reviewStudentByME({
        studentId: id,
        decision,
        reason: decision === "verified" ? "Bulk verified by M&E (ID proof already on file)" : "Marked under M&E review in bulk",
        reviewerName: (user as { full_name?: string })?.full_name || "M&E Coordinator",
      });
      processed += 1;
    });
    setSelectedIds([]);
    refresh();
    toast.success(`Updated ${processed} selected student record(s).`);
  }

  function handleRegisterOnBehalf(e: React.FormEvent) {
    e.preventDefault();
    if (!canCreateStudent) {
      toast.error("Assisted student creation is restricted in Super Admin RBAC.");
      return;
    }
    if (draft.phone && !/^\d{10}$/.test(draft.phone.replace(/\D/g, ""))) {
      toast.error("Please enter a valid 10-digit mobile number.");
      return;
    }
    const created = registerStudentRecord({
      ...draft,
      registeredBy: "me",
      actorName: (user as { full_name?: string })?.full_name || "M&E Coordinator",
    });
    if (draft.docName.trim()) {
      reviewStudentByME({
        studentId: created.id,
        decision: "pending_verification",
        documentName: draft.docName.trim(),
        documentType: draft.docType,
        reason: "ID uploaded during M&E assisted registration",
        reviewerName: (user as { full_name?: string })?.full_name || "M&E Coordinator",
      });
    }
    refresh();
    setNewOpen(false);
    setDraft((prev) => ({ ...prev, full_name: "", email: "", phone: "", docName: "" }));
    toast.success(`Registered ${created.full_name} (${created.student_ref}) into Registration Base.`);
  }

  const exportColumns: ExportColumn[] = [
    { key: "student_ref", label: "Reg Reference" },
    { key: "full_name", label: "Student Name" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "district", label: "District" },
    { key: "block", label: "Block" },
    { key: "school", label: "Institution" },
    { key: "institution_category", label: "Category" },
    { key: "grade", label: "Class" },
    { key: "gender", label: "Gender" },
    { key: "date_of_birth", label: "Date of Birth" },
    { key: "status_label", label: "Verification Status" },
    { key: "programme_base", label: "Programme Base" },
    { key: "id_doc", label: "ID Document" },
    { key: "test_code", label: "Test Code" },
    { key: "registered_on", label: "Registered On" },
    { key: "verified_on", label: "Verified On" },
    { key: "verification_note", label: "M&E Remarks" },
  ];

  function handleExportFiltered(kind: "csv" | "excel" | "pdf") {
    const rows = visible.map((s) => ({
      student_ref: s.student_ref,
      full_name: s.full_name,
      email: s.email || "—",
      phone: s.phone || "—",
      district: s.district || "—",
      block: s.block || "—",
      school: s.institution || s.school || "—",
      institution_category: String(s.institution_category || "").replaceAll("_", " ") || "—",
      grade: s.grade || "—",
      gender: s.gender || "—",
      date_of_birth: s.date_of_birth || "—",
      status_label: STATUS_LABEL[s.registration_status] || s.registration_status,
      programme_base: s.registration_status === "verified" ? "Yes" : "No",
      id_doc: s.id_document ? `${s.id_document.type}: ${s.id_document.name}` : "Not uploaded",
      test_code: s.test_code || "—",
      registered_on: s.registered_on || "—",
      verified_on: s.verified_on || "—",
      verification_note: s.verification_note || "—",
    }));
    const meta: Array<[string, string]> = [
      ["Verification Status", statusFilter === "all" ? "All statuses" : STATUS_LABEL[statusFilter] || statusFilter],
      ["District", districtFilter],
      ["Block", blockFilter],
      ["Institution", schoolFilter],
      ["Class", gradeFilter],
      ["Gender", genderFilter],
      ["Age Group", ageGroupFilter],
      ["Date Range", dateFrom || dateTo ? `${dateFrom || "..."} to ${dateTo || "..."}` : "All dates"],
      ["Search Query", query || "None"],
      ["Exported Records", String(rows.length)],
    ];
    const slug = `avenues-me-students-${statusFilter === "all" ? "filtered" : statusFilter}`;
    if (kind === "csv") {
      downloadTableCsv(slug, exportColumns, rows, meta);
      toast.success(`Downloaded ${rows.length} filtered student(s) as CSV.`);
    } else if (kind === "excel") {
      downloadTableExcel(slug, "M&E Filtered Student Report", exportColumns, rows, meta);
      toast.success(`Downloaded ${rows.length} filtered student(s) as Excel (.xls).`);
    } else {
      downloadTablePdf(
        slug,
        "M&E Student Registration & Verification Report",
        "Filtered export from M&E Registration Queue reflecting exact active filters",
        exportColumns.slice(0, 10),
        rows,
        meta,
      );
      toast.success(`Downloaded ${rows.length} filtered student(s) as PDF.`);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="M&E · Registration queue, documents & edits"
        title="Student registrations & verification"
        description={`Registration Base: ${counts.registrationBase} submitted · Programme Base: ${counts.programmeBase} M&E verified. Only M&E uploads/replaces ID proofs and issues assessment codes.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => handleExportFiltered("csv")}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> Filtered CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExportFiltered("excel")}>
              <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" /> Filtered Excel (.xls)
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExportFiltered("pdf")}>
              <FileText className="mr-1.5 h-3.5 w-3.5" /> Filtered PDF
            </Button>
            {canCreateStudent ? (
              <>
                <Button asChild variant="outline" size="sm">
                  <Link to="/me/bulk-registration">
                    <FileUp className="mr-1.5 h-3.5 w-3.5" /> Bulk register students
                  </Link>
                </Button>
                <Button onClick={() => setNewOpen(true)}>
                  <UserPlus className="mr-1.5 h-4 w-4" /> Register student on behalf
                </Button>
              </>
            ) : null}
          </div>
        }
      />

      <Card>
        <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Verification queue ({visible.length})</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Supports multi-document upload, editing student details, bulk actions, and all demographic/date filters.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge variant="outline">Pending: {counts.pending}</Badge>
            <Badge variant="secondary">Resubmitted: {counts.resubmitted}</Badge>
            <Badge variant="default">Verified: {counts.programmeBase}</Badge>
            <Badge variant="destructive">Returned/Rejected/Exc: {counts.returned + counts.rejected + counts.exceptions}</Badge>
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
              { key: "district", label: "District", value: districtFilter, onChange: (v) => { setDistrictFilter(v); setPage(1); }, options: districts.map((d) => ({ value: d, label: d })) },
              { key: "block", label: "Block", value: blockFilter, onChange: (v) => { setBlockFilter(v); setPage(1); }, options: blocks.map((b) => ({ value: b, label: b })) },
              { key: "school", label: "Institution", value: schoolFilter, onChange: (v) => { setSchoolFilter(v); setPage(1); }, options: schools.map((s) => ({ value: s, label: s })) },
              { key: "category", label: "Inst. Category", value: categoryFilter, onChange: (v) => { setCategoryFilter(v); setPage(1); }, options: categories.map((c) => ({ value: c, label: c.replaceAll("_", " ") })) },
              { key: "grade", label: "Class", value: gradeFilter, onChange: (v) => { setGradeFilter(v); setPage(1); }, options: grades.map((g) => ({ value: g, label: g })) },
              {
                key: "gender",
                label: "Gender",
                value: genderFilter,
                onChange: (v) => { setGenderFilter(v); setPage(1); },
                options: [{ value: "female", label: "Female" }, { value: "male", label: "Male" }, { value: "other", label: "Other" }],
              },
              {
                key: "age",
                label: "Age Group",
                value: ageGroupFilter,
                onChange: (v) => { setAgeGroupFilter(v); setPage(1); },
                options: AGE_BANDS.map((band) => ({ value: band, label: AGE_BAND_LABEL[band] || band })),
              },
              {
                key: "duplicate",
                label: "Duplicate Status",
                value: duplicateFilter,
                onChange: (v) => { setDuplicateFilter(v); setPage(1); },
                options: [{ value: "duplicate", label: "Flagged / Duplicate" }, { value: "unique", label: "Unique Record" }],
              },
            ]}
            dateRange={{
              from: dateFrom,
              to: dateTo,
              onFromChange: (v) => { setDateFrom(v); setPage(1); },
              onToChange: (v) => { setDateTo(v); setPage(1); },
              label: statusFilter === "verified" ? "Verified date:" : "Reg. date:",
            }}
            sort={{
              value: sortBy,
              dir: sortDir,
              options: [
                { value: "registered_on", label: "Registration date" },
                { value: "verified_on", label: "Verification date" },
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

          {canArchive ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/20 px-4 py-2.5 text-xs">
              <span className="text-muted-foreground">
                Soft-archive hides students from active lists. Restore anytime from the archived list.
              </span>
              <Button size="sm" variant={showArchived ? "default" : "outline"} onClick={() => setShowArchived((v) => !v)}>
                {showArchived ? "Hide archived" : `Show archived (${archivedStudents.length})`}
              </Button>
            </div>
          ) : null}

          {canArchive && showArchived ? (
            <div className="overflow-x-auto rounded-xl border border-dashed">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="py-2 pr-3">Archived student</th>
                    <th className="py-2 pr-3">Institution</th>
                    <th className="py-2 pr-3">Archived</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {archivedStudents.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-xs text-muted-foreground">
                        No archived students.
                      </td>
                    </tr>
                  ) : (
                    archivedStudents.map((row: any) => (
                      <tr key={row.id} className="border-b last:border-0">
                        <td className="py-2.5 pr-3">
                          <p className="font-medium">{row.full_name}</p>
                          <p className="text-xs text-muted-foreground">{row.student_ref}</p>
                        </td>
                        <td className="text-xs">{row.institution || row.school || "—"}</td>
                        <td className="text-xs text-muted-foreground">
                          {row.archived_at ? formatDateTime(row.archived_at) : "—"}
                          {row.archived_by ? ` · ${row.archived_by}` : ""}
                        </td>
                        <td>
                          <Button size="sm" variant="outline" onClick={() => handleRestore(row.id, row.student_ref)}>
                            <RefreshCw className="mr-1 h-3.5 w-3.5" /> Restore
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : null}

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2.5 text-xs">
              <span className="font-semibold">{selectedIds.length} student(s) selected</span>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => handleBulkReview("pending_verification")}>
                  Mark Under Review
                </Button>
                <Button size="sm" onClick={() => handleBulkReview("verified")}>
                  Bulk Verify (with ID on file)
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
                  Deselect all
                </Button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-3 pr-2">
                    <input
                      type="checkbox"
                      aria-label="Select all on page"
                      checked={allPagedSelected}
                      onChange={() =>
                        setSelectedIds(
                          allPagedSelected
                            ? selectedIds.filter((id) => !paged.some((r) => r.id === id))
                            : Array.from(new Set([...selectedIds, ...paged.map((r) => r.id)])),
                        )
                      }
                    />
                  </th>
                  <th>Student</th>
                  <th>Institution &amp; Block</th>
                  <th>Class · Gender</th>
                  <th>Reg / Ver Date</th>
                  <th>ID Docs</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((row) => {
                  const docCount = row.documents?.length || (row.id_document ? 1 : 0);
                  return (
                    <tr key={row.id} className="border-b last:border-0">
                      <td className="py-3 pr-2">
                        <input
                          type="checkbox"
                          aria-label={`Select ${row.full_name}`}
                          checked={selectedIds.includes(row.id)}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(row.id) ? prev.filter((i) => i !== row.id) : [...prev, row.id],
                            )
                          }
                        />
                      </td>
                      <td>
                        <p className="font-medium">{row.full_name}</p>
                        <p className="text-xs text-muted-foreground">{row.student_ref} · {row.email}</p>
                      </td>
                      <td>
                        <p className="text-xs font-medium">{row.institution || row.school}</p>
                        <p className="text-xs text-muted-foreground">{row.district} · {row.block}</p>
                      </td>
                      <td className="text-xs capitalize">{row.grade} · {row.gender || "—"}</td>
                      <td className="text-xs text-muted-foreground">
                        <p>{row.registered_on || "—"}</p>
                        {row.verified_on && <p className="text-[10.5px] text-emerald-700">Ver: {row.verified_on}</p>}
                      </td>
                      <td className="text-xs">
                        {docCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <FileCheck2 className="h-3.5 w-3.5" /> {docCount} doc(s)
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Missing</span>
                        )}
                      </td>
                      <td>
                        <Badge
                          variant={
                            row.registration_status === "verified"
                              ? "default"
                              : row.registration_status === "returned" || row.registration_status === "rejected" || row.registration_status === "exception"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {STATUS_LABEL[row.registration_status] || row.registration_status}
                        </Badge>
                      </td>
                      <td className="text-right">
                        <Button size="sm" variant="outline" onClick={() => openRecord(row)}>
                          Review &amp; edit
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {paged.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">No registrations match your active filters.</p>
            )}
          </div>

          <PaginationBar page={page} pageSize={pageSize} total={visible.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </CardContent>
      </Card>

      {/* Review, Multi-Document Management, Student Edit & Verification Dialog */}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>M&amp;E review, documents &amp; details management</DialogTitle>
            <DialogDescription>
              {selected?.full_name} · {selected?.student_ref} · Base:{" "}
              {selected?.registration_status === "verified" ? "Programme Base" : "Registration Base"}
            </DialogDescription>
          </DialogHeader>

          {selected && (
            <Tabs defaultValue="verify" className="space-y-4">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="verify">Verification &amp; Documents</TabsTrigger>
                <TabsTrigger value="edit" disabled={!canEditDetails}>
                  <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit Student Details
                </TabsTrigger>
              </TabsList>

              <TabsContent value="verify" className="space-y-4">
                <div className="grid gap-2 rounded-xl bg-secondary/40 p-4 text-xs sm:grid-cols-3">
                  <p><span className="text-muted-foreground">Institution</span><br /><strong>{selected.institution || selected.school}</strong></p>
                  <p><span className="text-muted-foreground">District / Block</span><br /><strong>{selected.district} · {selected.block}</strong></p>
                  <p><span className="text-muted-foreground">Class / Stream</span><br /><strong>{selected.grade} · {selected.stream || "General"}</strong></p>
                  <p><span className="text-muted-foreground">DOB / Gender</span><br /><strong className="capitalize">{selected.date_of_birth} · {selected.gender || "—"}</strong></p>
                  <p><span className="text-muted-foreground">Phone / Email</span><br /><strong>{selected.phone || "—"} · {selected.email}</strong></p>
                  <p><span className="text-muted-foreground">Assessment Code</span><br /><strong className="font-mono text-primary">{selected.test_code || "Issued upon verification"}</strong></p>
                </div>

                {/* Multi-document upload, replace & history */}
                <div className="space-y-3 rounded-xl border p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label htmlFor="me-id-doc" className="text-xs font-semibold">
                      Student ID documents (M&amp;E multi-upload &amp; replace)
                    </Label>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setDocName(`${selected.student_ref.toLowerCase()}-${docType.toLowerCase().replace(/\W+/g, "-")}.pdf`)}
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

                  {(selected.documents?.length > 0 || selected.id_document) && (
                    <div className="space-y-1.5 border-t border-border/60 pt-2.5">
                      <p className="font-semibold text-muted-foreground">Uploaded documents ({selected.documents?.length || 1})</p>
                      {(selected.documents?.length ? selected.documents : [selected.id_document]).map((doc: any, i: number) => (
                        <div key={doc.id || i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-secondary/30 px-2.5 py-1.5">
                          <div>
                            <span className="font-semibold">{doc.type}:</span> <span className="font-mono">{doc.name}</span>
                            <span className="ml-2 text-muted-foreground">by {doc.uploaded_by} · {doc.uploaded_at}</span>
                          </div>
                          <div className="flex gap-1.5">
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setPreviewDoc(previewDoc?.name === doc.name ? null : doc)}>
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
                        <Badge variant="outline" className="font-mono text-[10px]">{previewDoc.name}</Badge>
                      </div>
                      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                        <p><span className="text-muted-foreground">Student:</span> <strong>{selected.full_name} ({selected.student_ref})</strong></p>
                        <p><span className="text-muted-foreground">DOB:</span> <strong>{selected.date_of_birth}</strong></p>
                        <p><span className="text-muted-foreground">Institution:</span> {selected.institution || selected.school}</p>
                        <p><span className="text-muted-foreground">Uploaded:</span> {previewDoc.uploaded_by} · {previewDoc.uploaded_at}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Eligibility Checklist */}
                <div className="space-y-2 rounded-xl border p-4 text-xs">
                  <p className="font-semibold">Eligibility verification checklist</p>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={eligChecks.idMatch} onChange={(e) => setEligChecks((p) => ({ ...p, idMatch: e.target.checked }))} />
                    <span>Student name and Date of Birth match attached identification document</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={eligChecks.schoolMatch} onChange={(e) => setEligChecks((p) => ({ ...p, schoolMatch: e.target.checked }))} />
                    <span>Institution ({selected.institution || selected.school}) and class ({selected.grade}) confirmed eligible</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={eligChecks.noDuplicate} onChange={(e) => setEligChecks((p) => ({ ...p, noDuplicate: e.target.checked }))} />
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

                <DialogFooter className="flex-wrap gap-2">
                  <Button variant="outline" onClick={() => handleDecision("pending_verification")}>Under review</Button>
                  <Button variant="outline" onClick={() => handleDecision("exception")}><ShieldAlert className="mr-1 h-3.5 w-3.5" /> Exception</Button>
                  <Button variant="outline" onClick={() => handleDecision("returned")}>Return for correction</Button>
                  <Button variant="destructive" onClick={() => handleDecision("rejected")}><XCircle className="mr-1 h-3.5 w-3.5" /> Reject</Button>
                  <Button onClick={() => handleDecision("verified")}><CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Verify &amp; issue code</Button>
                  {canArchive ? (
                    <Button variant="outline" onClick={handleArchiveSelected}>
                      Archive student
                    </Button>
                  ) : null}
                </DialogFooter>
              </TabsContent>

              <TabsContent value="edit">
                <form onSubmit={handleSaveStudentEdit} className="grid gap-3 text-xs sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="me-ed-name">Full name</Label>
                    <Input id="me-ed-name" required value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="me-ed-phone">Phone</Label>
                    <Input id="me-ed-phone" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="me-ed-dob">Date of birth</Label>
                    <Input id="me-ed-dob" type="date" value={editForm.date_of_birth} onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="me-ed-gender">Gender</Label>
                    <select id="me-ed-gender" className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs" value={editForm.gender} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}>
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="me-ed-school">Institution</Label>
                    <select id="me-ed-school" className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs" value={editForm.school} onChange={(e) => setEditForm({ ...editForm, school: e.target.value })}>
                      {schoolOptions.map((s: any) => <option key={s.name} value={s.name}>{s.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="me-ed-grade">Class</Label>
                    <select id="me-ed-grade" className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs" value={editForm.grade} onChange={(e) => setEditForm({ ...editForm, grade: e.target.value })}>
                      {classOptions.map((g: string) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="me-ed-stream">Stream</Label>
                    <select id="me-ed-stream" className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs" value={editForm.stream} onChange={(e) => setEditForm({ ...editForm, stream: e.target.value })}>
                      {STREAMS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="me-ed-reason">Correction reason (logged in audit history)</Label>
                    <Input id="me-ed-reason" required placeholder="e.g. Updated spelling per school bonafide letter" value={editReason} onChange={(e) => setEditReason(e.target.value)} />
                  </div>
                  <div className="sm:col-span-2">
                    <Button type="submit">Save M&amp;E student correction</Button>
                  </div>
                </form>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      {/* Register Student on Behalf Modal */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Register student on their behalf</DialogTitle>
            <DialogDescription>
              Assisted registration by M&amp;E using active master data. Enters Registration Base pending ID verification.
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
                  const found = schoolOptions.find((s: any) => s.name === e.target.value);
                  setDraft({ ...draft, school: e.target.value, district: found?.district || draft.district, block: found?.block || draft.block });
                }}
              >
                {schoolOptions.map((s: any) => <option key={s.name} value={s.name}>{s.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="mb-grade">Class</Label>
              <select id="mb-grade" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={draft.grade} onChange={(e) => setDraft({ ...draft, grade: e.target.value })}>
                {classOptions.map((g: string) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="mb-stream">Stream</Label>
              <select id="mb-stream" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={draft.stream} onChange={(e) => setDraft({ ...draft, stream: e.target.value })}>
                {STREAMS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="mb-doc">Attach initial ID proof (optional)</Label>
              <Input id="mb-doc" type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setDraft({ ...draft, docName: e.target.files?.[0]?.name || "" })} />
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
