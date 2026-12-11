"use client";

import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Link } from "@/lib/router";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useMe } from "@/components/me/MeProvider";
import { CardTable } from "@/components/common/CardTable";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { bulkImportByME } from "@/lib/demoStoreOps";
import { hasRbacPermission } from "@/lib/rbac";
import { workspaceOf } from "@/lib/workspaces";
import { downloadTableCsv, downloadTableExcel } from "@/lib/reportExports";
import { useAuth } from "@/lib/AuthContext";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  STUDENT_REG_FIELDS,
  STUDENT_REG_SAMPLE_CSV,
  STUDENT_REG_TEMPLATE_COLS,
  STUDENT_REG_TEMPLATE_ROWS,
  autoDetectStudentColumns,
  parseSpreadsheetTextRows,
  parseXlsxFileBuffer,
} from "@/lib/meSpreadsheet";

const REQUIRED_KEYS = ["full_name", "email", "school", "grade"] as const;

type Step = 1 | 2 | 3;

function StepPill({ n, label, active, done }: { n: number; label: string; active: boolean; done: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold",
        active
          ? "border-primary bg-primary/10 text-primary"
          : done
            ? "border-emerald-300 bg-emerald-50 text-emerald-800"
            : "border-border bg-card text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "flex h-5 w-5 items-center justify-center rounded-full text-[10px]",
          active ? "bg-primary text-primary-foreground" : done ? "bg-emerald-600 text-white" : "bg-secondary text-muted-foreground",
        )}
      >
        {done && !active ? "✓" : n}
      </span>
      {label}
    </div>
  );
}

export default function MeBulkRegistrationView() {
  const { students, batches, counts, refresh } = useMe();
  const { user } = useAuth();
  const pathname = usePathname() || "";
  const inAdmin = pathname.startsWith("/admin");
  const queueHref = inAdmin ? "/admin/verify" : "/me/queue";
  const uploadsHref = inAdmin ? "/admin/verify" : "/me/uploads";

  const [step, setStep] = useState<Step>(1);
  const [showMapping, setShowMapping] = useState(false);
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [colMap, setColMap] = useState<Record<string, string>>({});
  const [fileName, setFileName] = useState("");
  const [lastBatchResult, setLastBatchResult] = useState<{
    imported: number;
    duplicates: number;
    discrepancies: number;
    batchId: string;
  } | null>(null);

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
        ? "Already registered"
        : missingField
          ? "Missing name, email, school or class"
          : badEmail
            ? "Invalid email"
            : "";
      return { ...row, _duplicate: isDuplicate, _missing: missingField || badEmail, _reason: reason };
    });
  }, [rawRows, colMap, existingEmails, existingPhones]);

  const validRows = mappedPreview.filter((r) => !r._duplicate && !r._missing);
  const dupCount = mappedPreview.filter((r) => r._duplicate).length;
  const invalidCount = mappedPreview.filter((r) => !r._duplicate && r._missing).length;
  const mappingOk = REQUIRED_KEYS.every((key) => Boolean(colMap[key]));

  function resetFile() {
    setRawHeaders([]);
    setRawRows([]);
    setColMap({});
    setFileName("");
    setShowMapping(false);
    setStep(1);
  }

  function applyParsed(headers: string[], rows: Record<string, string>[], name: string) {
    const detected = autoDetectStudentColumns(headers);
    setRawHeaders(headers);
    setRawRows(rows);
    setColMap(detected);
    setFileName(name);
    setLastBatchResult(null);
    const ok = REQUIRED_KEYS.every((key) => Boolean(detected[key]));
    setShowMapping(!ok);
    setStep(2);
  }

  function loadTextSpreadsheet(text: string, name: string) {
    try {
      const { headers, rows } = parseSpreadsheetTextRows(text);
      applyParsed(headers, rows, name);
      toast.success(`Loaded ${rows.length} row(s) from ${name}`);
    } catch (err: any) {
      toast.error(err?.message || "Could not read this file.");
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
          toast.error("File needs a header row and at least one student.");
          return;
        }
        const headers = grid[0];
        const parsed = grid.slice(1).map((cells) => Object.fromEntries(headers.map((h, i) => [h, cells[i] || ""])));
        applyParsed(headers, parsed, file.name);
        toast.success(`Loaded ${parsed.length} row(s) from ${file.name}`);
      } catch {
        toast.error("Could not read this Excel file. Try CSV or the Excel template.");
      }
      return;
    }
    loadTextSpreadsheet(await file.text(), file.name);
  }

  function confirmRegistrationImport() {
    if (!validRows.length) {
      toast.error("No new students to register. Fix duplicates or missing fields first.");
      return;
    }
    if (!mappingOk) {
      toast.error("Map Name, Email, Institution and Class first.");
      setShowMapping(true);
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
    resetFile();
    setStep(3);
    toast.success(`Registered ${result.created.length} student(s).`);
  }

  function downloadFailedPreview() {
    const failed = mappedPreview.filter((r) => r._duplicate || r._missing);
    if (!failed.length) {
      toast.info("Nothing failed in this file.");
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
        { key: "_reason", label: "Reason" },
      ],
      failed,
    );
    toast.success(`Downloaded ${failed.length} skipped row(s)`);
  }

  function downloadBatchErrors(batch: any) {
    let parsed: any[] = [];
    try {
      parsed = JSON.parse(batch.error_summary || "[]");
    } catch {
      parsed = [];
    }
    if (!parsed.length) {
      toast.info("No failed records for this batch.");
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={inAdmin ? "Admin · Bulk register" : "M&E · Bulk register"}
        title="Bulk student registration"
        description="Three steps: download the template, upload your file, then register the valid students."
        actions={
          <Button asChild size="sm" variant="outline">
            <Link to={queueHref}>
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back to queue
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <StepPill n={1} label="Upload file" active={step === 1} done={step > 1} />
        <StepPill n={2} label="Check students" active={step === 2} done={step === 3 && !rawRows.length} />
        <StepPill n={3} label="Done" active={step === 3} done={Boolean(lastBatchResult) && step === 3} />
      </div>

      {!canImport && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-950">
          Bulk registration is blocked for your role in Super Admin permissions.
        </p>
      )}

      {step === 1 && (
        <SectionCard title="Step 1 · Get the template and upload your roster">
          <div className="space-y-5">
            <div className="avenues-inset-card space-y-3 bg-white px-4 py-4">
              <p className="text-[12px] font-semibold text-[#4A2410]">A. Download template</p>
              <p className="text-[11.5px] text-muted-foreground">
                Fill Name, Email, Institution and Class. Other columns are optional.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadTableCsv("avenues-student-registration-template", STUDENT_REG_TEMPLATE_COLS, STUDENT_REG_TEMPLATE_ROWS)
                  }
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" /> CSV template
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadTableExcel(
                      "avenues-student-registration-template",
                      "Student Registration",
                      STUDENT_REG_TEMPLATE_COLS,
                      STUDENT_REG_TEMPLATE_ROWS,
                    )
                  }
                >
                  <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" /> Excel template
                </Button>
              </div>
            </div>

            <div className="avenues-inset-card space-y-3 bg-white px-4 py-4">
              <p className="text-[12px] font-semibold text-[#4A2410]">B. Upload filled file</p>
              <p className="text-[11.5px] text-muted-foreground">CSV or Excel (.xls / .xlsx)</p>
              <input
                aria-label="Upload student roster"
                type="file"
                disabled={!canImport}
                accept=".csv,.tsv,.xls,.xlsx,.xml,text/csv"
                onChange={handleFile}
                className="block w-full max-w-md text-[12px] file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-[11px] file:font-semibold file:text-primary-foreground"
              />
              <button
                type="button"
                disabled={!canImport}
                className="text-[11.5px] font-medium text-primary hover:underline disabled:opacity-50"
                onClick={() => loadTextSpreadsheet(STUDENT_REG_SAMPLE_CSV, "sample-student-registration.csv")}
              >
                Or try a sample file
              </button>
            </div>
          </div>
        </SectionCard>
      )}

      {step === 2 && rawRows.length > 0 && (
        <SectionCard
          title="Step 2 · Check who can be registered"
          description={`${fileName} · ${mappedPreview.length} row(s) found`}
          action={
            <Button size="sm" variant="ghost" onClick={resetFile}>
              Choose another file
            </Button>
          }
        >
          <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="avenues-inset-card bg-white px-3 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Ready</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-emerald-700">{validRows.length}</p>
              </div>
              <div className="avenues-inset-card bg-white px-3 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Already registered</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-amber-700">{dupCount}</p>
              </div>
              <div className="avenues-inset-card bg-white px-3 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Needs fix</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-rose-700">{invalidCount}</p>
              </div>
            </div>

            {!mappingOk && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-950">
                We could not match required columns automatically. Open column mapping below and pick Name, Email, Institution and Class.
              </p>
            )}

            {validRows.length === 0 && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-950">
                No new students to register. Everyone in this file is already registered or missing required fields.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setShowMapping((v) => !v)}>
                {showMapping ? "Hide column mapping" : "Fix column mapping"}
              </Button>
              {(dupCount > 0 || invalidCount > 0) && (
                <Button type="button" size="sm" variant="outline" onClick={downloadFailedPreview}>
                  <Download className="mr-1.5 h-3.5 w-3.5" /> Download skipped rows
                </Button>
              )}
            </div>

            {showMapping && (
              <div className="avenues-inset-card space-y-3 bg-white px-3 py-3">
                <p className="text-[11.5px] text-muted-foreground">
                  Match your file columns to our fields. Required: Name, Email, Institution, Class.
                </p>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {STUDENT_REG_FIELDS.map((field) => (
                    <label key={field.key} className="block text-[11px]">
                      <span className="mb-1 block font-medium text-[#4A2410]">{field.label}</span>
                      <select
                        aria-label={`Map ${field.label}`}
                        value={colMap[field.key] || ""}
                        onChange={(e) => setColMap((prev) => ({ ...prev, [field.key]: e.target.value }))}
                        className="h-9 w-full rounded-md border border-input bg-background px-2 text-[12px]"
                      >
                        <option value="">Not mapped</option>
                        {rawHeaders.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <CardTable minWidth={720}>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Student</th>
                  <th>Email</th>
                  <th>Institution</th>
                  <th>Class</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {mappedPreview.map((r) => (
                  <tr key={r.row_number}>
                    <td className="text-muted-foreground">{r.row_number}</td>
                    <td className="font-medium text-[#4A2410]">{r.full_name || "—"}</td>
                    <td>{r.email || "—"}</td>
                    <td>{r.school || "—"}</td>
                    <td>{r.grade || "—"}</td>
                    <td>
                      {r._duplicate || r._missing ? (
                        <Badge variant="destructive">{r._reason}</Badge>
                      ) : (
                        <Badge variant="default">Ready</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </CardTable>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
              <Button type="button" size="sm" variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back
              </Button>
              <Button type="button" size="sm" disabled={!canImport || validRows.length === 0 || !mappingOk} onClick={confirmRegistrationImport}>
                <FileUp className="mr-1.5 h-3.5 w-3.5" />
                Register {validRows.length} student{validRows.length === 1 ? "" : "s"}
              </Button>
            </div>
          </div>
        </SectionCard>
      )}

      {step === 3 && lastBatchResult && (
        <SectionCard title="Step 3 · Registration complete">
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[12px] text-emerald-950">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Batch {lastBatchResult.batchId}: {lastBatchResult.imported} student(s) added to Registration Base
                </p>
                <p className="mt-1 text-emerald-900">
                  {lastBatchResult.duplicates} already registered · {lastBatchResult.discrepancies} invalid row(s) skipped.
                  They stay pending until ID verification.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link to={queueHref}>
                  Open verification queue <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setLastBatchResult(null);
                  setStep(1);
                }}
              >
                <Upload className="mr-1.5 h-3.5 w-3.5" /> Register another file
              </Button>
              {!inAdmin ? (
                <Button asChild size="sm" variant="outline">
                  <Link to={uploadsHref}>Upload ID documents</Link>
                </Button>
              ) : null}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Registration Base now has {counts.registrationBase} student(s) · {counts.pending} pending verification.
            </p>
          </div>
        </SectionCard>
      )}

      {batches.length > 0 && (
        <SectionCard title="Recent uploads" description="Last batches from this workspace">
          <CardTable minWidth={640}>
            <thead>
              <tr>
                <th>Batch</th>
                <th>File</th>
                <th>Registered</th>
                <th>Skipped</th>
                <th>Date</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {batches.slice(0, 8).map((b) => (
                <tr key={b.id}>
                  <td className="font-mono text-[11px]">{b.batch_id}</td>
                  <td className="font-medium">{b.file_name}</td>
                  <td>{b.imported}</td>
                  <td>{(b.duplicates || 0) + (b.failed || 0)}</td>
                  <td className="text-muted-foreground">{formatDate(b.uploaded_at, "d MMM yyyy")}</td>
                  <td className="text-right">
                    {b.failed > 0 || b.duplicates > 0 ? (
                      <Button size="sm" variant="outline" onClick={() => downloadBatchErrors(b)}>
                        <Download className="mr-1 h-3 w-3" /> Skipped CSV
                      </Button>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">Clean</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </CardTable>
        </SectionCard>
      )}
    </div>
  );
}
