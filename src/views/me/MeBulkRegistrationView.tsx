"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { ArrowRight, CheckCircle2, Database, Download, FileSpreadsheet, FileUp, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { StatCard } from "@/components/common/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bulkImportByME } from "@/lib/demoStoreOps";
import { hasRbacPermission } from "@/lib/rbac";
import { workspaceOf } from "@/lib/workspaces";
import { downloadTableCsv, downloadTableExcel } from "@/lib/reportExports";
import { useAuth } from "@/lib/AuthContext";
import { formatDate } from "@/lib/format";
import {
  STUDENT_REG_FIELDS,
  STUDENT_REG_SAMPLE_CSV,
  STUDENT_REG_TEMPLATE_COLS,
  STUDENT_REG_TEMPLATE_ROWS,
  autoDetectStudentColumns,
  parseSpreadsheetTextRows,
  parseXlsxFileBuffer,
} from "@/lib/meSpreadsheet";

export default function MeBulkRegistrationView() {
  const { students, batches, counts, refresh } = useMe();
  const { user } = useAuth();
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [colMap, setColMap] = useState<Record<string, string>>({});
  const [fileName, setFileName] = useState("");
  const [lastBatchResult, setLastBatchResult] = useState<{ imported: number; duplicates: number; discrepancies: number; batchId: string } | null>(null);

  const canImport = hasRbacPermission(workspaceOf(user), "bulk_import", "import");

  const existingEmails = useMemo(
    () => new Set(students.map((s) => String(s.email || "").toLowerCase())),
    [students],
  );
  const existingPhones = useMemo(
    () => new Set(students.map((s) => String(s.phone || "").trim()).filter(Boolean)),
    [students],
  );

  const mappedPreview = useMemo(() => {
    return rawRows.map((raw, idx) => {
      const row = {
        row_number: idx + 1,
        full_name: raw[colMap.full_name] || "",
        email: raw[colMap.email] || "",
        school: raw[colMap.school] || "",
        district: raw[colMap.district] || "East Khasi Hills",
        block: raw[colMap.block] || "",
        institution_category: raw[colMap.institution_category] || "",
        grade: raw[colMap.grade] || "",
        stream: raw[colMap.stream] || "",
        gender: raw[colMap.gender] || "",
        date_of_birth: raw[colMap.date_of_birth] || "",
        phone: raw[colMap.phone] || "",
        paper_submit: raw[colMap.paper_submit] || "no",
      };
      const isDuplicate =
        Boolean(row.email && existingEmails.has(row.email.toLowerCase())) ||
        Boolean(row.phone && existingPhones.has(row.phone.trim()));
      const missingField = !row.full_name || !row.email || !row.school || !row.grade;
      const badEmail = Boolean(row.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email);
      const reason = isDuplicate
        ? "Duplicate email/phone already in Registration Base"
        : missingField
          ? "Missing required field(s)"
          : badEmail
            ? "Invalid email format"
            : "";
      return { ...row, _duplicate: isDuplicate, _missing: missingField || badEmail, _reason: reason };
    });
  }, [rawRows, colMap, existingEmails, existingPhones]);

  const validCount = mappedPreview.filter((r) => !r._duplicate && !r._missing).length;
  const dupCount = mappedPreview.filter((r) => r._duplicate).length;
  const invalidCount = mappedPreview.filter((r) => !r._duplicate && r._missing).length;

  function loadTextSpreadsheet(text: string, name: string) {
    try {
      const { headers, rows } = parseSpreadsheetTextRows(text);
      setRawHeaders(headers);
      setRawRows(rows);
      setColMap(autoDetectStudentColumns(headers));
      setFileName(name);
      setLastBatchResult(null);
    } catch (err: any) {
      toast.error(err?.message || "Could not parse spreadsheet.");
    }
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.name.toLowerCase().endsWith(".xlsx")) {
      try {
        const grid = await parseXlsxFileBuffer(await file.arrayBuffer());
        if (grid.length < 2) {
          toast.error("Excel workbook needs a header row and at least one student row.");
          return;
        }
        const headers = grid[0];
        const parsed = grid.slice(1).map((cells) => Object.fromEntries(headers.map((h, i) => [h, cells[i] || ""])));
        setRawHeaders(headers);
        setRawRows(parsed);
        setColMap(autoDetectStudentColumns(headers));
        setFileName(file.name);
        setLastBatchResult(null);
        toast.success(`Parsed ${parsed.length} student row(s) from ${file.name}`);
      } catch {
        toast.error("Could not read this .xlsx workbook. Try saving as CSV or Excel .xls template.");
      }
      return;
    }
    loadTextSpreadsheet(await file.text(), file.name);
  }

  function confirmRegistrationImport() {
    if (!mappedPreview.length) return;
    if (!colMap.full_name || !colMap.email || !colMap.school || !colMap.grade) {
      toast.error("Map all required fields (Name, Email, Institution, Class) before registering.");
      return;
    }
    const result = bulkImportByME(
      mappedPreview,
      fileName || "bulk-student-registration.csv",
      (user as { full_name?: string })?.full_name || "M&E Coordinator",
    );
    refresh();
    setLastBatchResult({
      imported: result.created.length,
      duplicates: result.duplicates,
      discrepancies: result.discrepancies,
      batchId: result.batch.batch_id,
    });
    setRawHeaders([]);
    setRawRows([]);
    setFileName("");
    toast.success(
      `Registered ${result.created.length} student(s) into Registration Base (${result.duplicates} duplicate skipped, ${result.discrepancies} failed row(s)).`,
    );
  }

  function downloadFailedPreview() {
    const failed = mappedPreview.filter((r) => r._duplicate || r._missing);
    if (!failed.length) {
      toast.info("No failed or duplicate rows in current preview.");
      return;
    }
    downloadTableCsv(
      `failed-bulk-registration-${fileName || "preview"}`,
      [
        { key: "row_number", label: "Row #" },
        { key: "full_name", label: "Full Name" },
        { key: "email", label: "Email" },
        { key: "school", label: "Institution" },
        { key: "grade", label: "Class" },
        { key: "_reason", label: "Failure / Duplicate Reason" },
      ],
      failed,
    );
    toast.success(`Downloaded ${failed.length} failed/duplicate record(s)`);
  }

  function downloadBatchErrors(batch: any) {
    let parsed: any[] = [];
    try {
      parsed = JSON.parse(batch.error_summary || "[]");
    } catch {
      parsed = [];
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
        { key: "reason", label: "Validation / Duplicate Reason" },
      ],
      parsed,
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="M&E · Registration Base only"
        title="Bulk student registration"
        description="Register multiple students at once via Excel or CSV. Newly registered students enter the Registration Base as Pending Verification — Programme Base stays unchanged until M&E verifies their ID proof."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadTableCsv("avenues-student-registration-template", STUDENT_REG_TEMPLATE_COLS, STUDENT_REG_TEMPLATE_ROWS)
              }
            >
              <Download className="mr-1.5 h-3.5 w-3.5" /> CSV template
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadTableExcel(
                  "avenues-student-registration-template",
                  "Student Registration",
                  STUDENT_REG_TEMPLATE_COLS,
                  STUDENT_REG_TEMPLATE_ROWS,
                )
              }
            >
              <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" /> Excel template (.xls)
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/me/uploads">
                Bulk ID docs &amp; quality <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        }
      />

      <div className="avenues-grid-3">
        <StatCard
          tone="info"
          label="Registration Base"
          value={counts.registrationBase}
          hint="Increases immediately on bulk registration"
          icon={UserPlus}
        />
        <StatCard
          tone="positive"
          label="Programme Base"
          value={counts.programmeBase}
          hint="Unchanged until M&E uploads ID & verifies"
          icon={ShieldCheck}
        />
        <StatCard
          tone={counts.pending > 0 ? "caution" : "neutral"}
          label="Pending Verification"
          value={counts.pending}
          hint="Awaiting ID document upload & approval"
          icon={Database}
        />
      </div>

      {lastBatchResult && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/70 p-4 text-xs text-emerald-950">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <div>
              <p className="font-semibold">
                Batch {lastBatchResult.batchId} registered {lastBatchResult.imported} student(s) into Registration Base
              </p>
              <p className="mt-0.5 text-emerald-900">
                {lastBatchResult.duplicates} duplicate(s) skipped · {lastBatchResult.discrepancies} invalid row(s) excluded. Next step: upload their ID proofs in{" "}
                <strong>Bulk ID docs &amp; quality</strong> or review them in the <strong>Registration queue</strong>.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/me/queue">Open Registration queue</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/me/uploads">Upload ID documents</Link>
            </Button>
          </div>
        </div>
      )}

      <SectionCard
        title="Register students in bulk (Excel / CSV -> Registration Base)"
        description="Upload a student roster, map columns (including paper_submit yes/no), check duplicate/missing validation, and confirm registration. Paper-submit students are queued for M&E answer entry after verification."
        action={
          <Button
            size="sm"
            variant="outline"
            disabled={!canImport}
            onClick={() => loadTextSpreadsheet(STUDENT_REG_SAMPLE_CSV, "sample-student-registration.csv")}
          >
            <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" /> Load sample roster (1 duplicate)
          </Button>
        }
      >
        <div className="space-y-4">
          {!canImport && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Bulk student registration is currently restricted for M&amp;E in Super Admin RBAC Permissions.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Input
              aria-label="Upload student registration Excel or CSV file"
              type="file"
              disabled={!canImport}
              accept=".csv,.tsv,.xls,.xlsx,.xml,text/csv"
              onChange={handleFile}
              className="max-w-sm"
            />
            <span className="text-xs text-muted-foreground">Supports CSV, TSV and Excel (.xls / .xlsx)</span>
          </div>

          {rawHeaders.length > 0 && (
            <div className="space-y-4 rounded-xl border border-border bg-secondary/20 p-4">
              <div>
                <p className="text-xs font-semibold">1. Column mapping · {fileName}</p>
                <p className="text-[11px] text-muted-foreground">
                  Map spreadsheet columns to student registration fields:
                </p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {STUDENT_REG_FIELDS.map((field) => (
                    <div key={field.key} className="space-y-1 text-xs">
                      <span className="font-medium text-muted-foreground">{field.label}</span>
                      <select
                        aria-label={`Map ${field.label}`}
                        value={colMap[field.key] || ""}
                        onChange={(e) => setColMap((prev) => ({ ...prev, [field.key]: e.target.value }))}
                        className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                      >
                        <option value="">-- Not mapped --</option>
                        {rawHeaders.map((h) => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="default">Ready to register: {validCount}</Badge>
                  <Badge variant="secondary">Duplicates skipped: {dupCount}</Badge>
                  {invalidCount > 0 && <Badge variant="destructive">Invalid / missing: {invalidCount}</Badge>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={downloadFailedPreview}>
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Failed rows CSV
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { setRawHeaders([]); setRawRows([]); setFileName(""); }}>
                    Clear
                  </Button>
                  <Button size="sm" disabled={validCount === 0} onClick={confirmRegistrationImport}>
                    <FileUp className="mr-1.5 h-3.5 w-3.5" /> Register {validCount} student(s) in Registration Base
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="py-2">#</th>
                      <th>Student Name</th>
                      <th>Email</th>
                      <th>Institution</th>
                      <th>District · Block</th>
                      <th>Class · Gender</th>
                      <th>Validation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mappedPreview.map((r) => (
                      <tr key={r.row_number} className="border-b last:border-0">
                        <td className="py-2 text-muted-foreground">{r.row_number}</td>
                        <td className="font-medium">{r.full_name || "—"}</td>
                        <td>{r.email || "—"}</td>
                        <td>{r.school || "—"}</td>
                        <td>{r.district}{r.block ? ` · ${r.block}` : ""}</td>
                        <td>{r.grade || "—"}{r.gender ? ` · ${r.gender}` : ""}</td>
                        <td>
                          {r._duplicate ? (
                            <Badge variant="destructive">Duplicate (will skip)</Badge>
                          ) : r._missing ? (
                            <Badge variant="destructive">{r._reason}</Badge>
                          ) : (
                            <Badge variant="default">Valid · Registration Base</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title={`Bulk student registration history (${batches.length})`}
        description="Every batch logs imported Registration Base records and downloadable failed/duplicate rows"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-2.5">Batch ID</th>
                <th>File</th>
                <th>Total Rows</th>
                <th>Registered</th>
                <th>Duplicates</th>
                <th>Failed</th>
                <th>Uploaded By</th>
                <th>Date</th>
                <th className="text-right">Failed CSV</th>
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
                    {b.failed > 0 || b.duplicates > 0 ? (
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
