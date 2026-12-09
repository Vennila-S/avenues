"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileCheck2, FileSpreadsheet, FileUp, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { bulkImportByME, bulkMatchDocumentsToStudents, discardDuplicateStudent, reviewStudentByME } from "@/lib/demoStoreOps";
import { hasRbacPermission } from "@/lib/rbac";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf } from "@/lib/reportExports";
import { useAuth } from "@/lib/AuthContext";
import { getMockStore } from "@/lib/mockData";
import { formatDate, formatDateTime } from "@/lib/format";

const SAMPLE_CSV = `student_name,email_address,institution,district_name,block_name,class_grade,mobile
Kyrshanlang Marwein,kyrshan.marwein@student.demo,Mylliem Higher Secondary School,East Khasi Hills,Mylliem,Class XI,9863011223
Banri Khongwir,student@demo.avenues.local,Government Girls Higher Secondary School Shillong,East Khasi Hills,Shillong Urban,Class X,9810000001
Nida Warjri,nida.warjri@student.demo,Mawphlang Secondary School,East Khasi Hills,Mawphlang,Class X,9863044556`;

const TARGET_FIELDS = [
  { key: "full_name", label: "Full Name *" },
  { key: "email", label: "Email *" },
  { key: "school", label: "Institution *" },
  { key: "district", label: "District *" },
  { key: "block", label: "Block" },
  { key: "grade", label: "Class / Grade *" },
  { key: "phone", label: "Phone" },
] as const;

export default function MeUploadsView() {
  const { students, batches, counts, refresh } = useMe();
  const { user } = useAuth();
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [colMap, setColMap] = useState<Record<string, string>>({});
  const [fileName, setFileName] = useState("");
  const [bulkDocType, setBulkDocType] = useState("School ID Card");
  const [docMatchResult, setDocMatchResult] = useState<{ matchedCount: number; unmatched: string[] } | null>(null);
  const canImport = hasRbacPermission("me", "bulk_import", "import");
  const canDeleteDup = hasRbacPermission("me", "student_records_delete", "delete");
  const canUploadDocs = hasRbacPermission("me", "me_verification", "upload");

  const existingEmails = useMemo(
    () => new Set(students.map((s) => String(s.email || "").toLowerCase())),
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
        grade: raw[colMap.grade] || "",
        phone: raw[colMap.phone] || "",
      };
      const isDuplicate = Boolean(row.email && existingEmails.has(row.email.toLowerCase()));
      const missingField = !row.full_name || !row.email || !row.school || !row.grade;
      const badEmail = Boolean(row.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email);
      const reason = isDuplicate
        ? "Duplicate email already in Registration Base"
        : missingField
          ? "Missing required field(s)"
          : badEmail
            ? "Invalid email format"
            : "";
      return { ...row, _duplicate: isDuplicate, _missing: missingField || badEmail, _reason: reason };
    });
  }, [rawRows, colMap, existingEmails]);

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
      (s) => !s.phone?.trim() || !s.date_of_birth?.trim() || !s.school?.trim() || !s.block?.trim(),
    );
    const incorrectEntries = students.filter((s) => {
      const badEmail = s.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email);
      const badPhone = s.phone && !/^\d{10}$/.test(String(s.phone).replace(/\D/g, ""));
      return badEmail || badPhone;
    });
    const corrections = getMockStore()._corrections || [];

    return { duplicates, missingFields, incorrectEntries, corrections };
  }, [students]);

  function autoDetectMapping(headers: string[]) {
    const findCol = (hints: string[]) =>
      headers.find((h) => hints.some((hint) => h.toLowerCase().includes(hint))) || "";
    return {
      full_name: findCol(["full_name", "student_name", "name"]),
      email: findCol(["email"]),
      school: findCol(["school", "institution"]),
      district: findCol(["district"]),
      block: findCol(["block"]),
      grade: findCol(["grade", "class"]),
      phone: findCol(["phone", "mobile"]),
    };
  }

  function parseSpreadsheetText(text: string, name: string) {
    // Support Excel SpreadsheetML XML (.xls) as well as CSV/TSV
    if (text.trim().startsWith("<") && text.includes("<Row")) {
      const doc = new DOMParser().parseFromString(text, "text/xml");
      const rows = Array.from(doc.getElementsByTagName("Row")).map((r) =>
        Array.from(r.getElementsByTagName("Data")).map((d) => d.textContent?.trim() || ""),
      );
      const nonEmpty = rows.filter((r) => r.some(Boolean));
      if (nonEmpty.length < 2) {
        toast.error("Excel sheet needs header and student rows.");
        return;
      }
      const headers = nonEmpty[0];
      const parsed = nonEmpty.slice(1).map((cells) =>
        Object.fromEntries(headers.map((h, i) => [h, cells[i] || ""])),
      );
      setRawHeaders(headers);
      setRawRows(parsed);
      setColMap(autoDetectMapping(headers));
      setFileName(name);
      return;
    }

    const lines = text.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) {
      toast.error("Spreadsheet needs a header row and at least one student row.");
      return;
    }
    const sep = lines[0].includes("\t") ? "\t" : ",";
    const headers = lines[0].split(sep).map((h) => h.trim().replace(/^"|"$/g, ""));
    const parsed = lines.slice(1).map((line) => {
      const cells = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
      return Object.fromEntries(headers.map((h, i) => [h, cells[i] || ""]));
    });
    setRawHeaders(headers);
    setRawRows(parsed);
    setColMap(autoDetectMapping(headers));
    setFileName(name);
  }

  async function parseXlsxBuffer(buffer: ArrayBuffer): Promise<string[][]> {
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    const dec = new TextDecoder("utf-8");

    async function inflateEntry(compMethod: number, compSlice: Uint8Array): Promise<string> {
      if (compMethod === 0) return dec.decode(compSlice);
      if (compMethod === 8 && typeof DecompressionStream !== "undefined") {
        const ds = new DecompressionStream("deflate-raw");
        const writer = ds.writable.getWriter();
        const safeCopy = new Uint8Array(compSlice.byteLength);
        safeCopy.set(compSlice);
        void writer.write(safeCopy).then(() => writer.close());
        const out = await new Response(ds.readable).arrayBuffer();
        return dec.decode(out);
      }
      throw new Error("Unsupported .xlsx compression method");
    }

    const files = new Map<string, { method: number; data: Uint8Array }>();
    let eocdOffset = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i -= 1) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }

    if (eocdOffset >= 0) {
      const cdSize = view.getUint32(eocdOffset + 12, true);
      const cdOffset = view.getUint32(eocdOffset + 16, true);
      let pos = cdOffset;
      const cdEnd = cdOffset + cdSize;
      while (pos + 46 <= cdEnd && pos + 46 <= bytes.length) {
        if (view.getUint32(pos, true) !== 0x02014b50) break;
        const method = view.getUint16(pos + 10, true);
        const compSize = view.getUint32(pos + 20, true);
        const nameLen = view.getUint16(pos + 28, true);
        const extraLen = view.getUint16(pos + 30, true);
        const commentLen = view.getUint16(pos + 32, true);
        const localOffset = view.getUint32(pos + 42, true);
        const name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
        if (localOffset + 30 <= bytes.length && view.getUint32(localOffset, true) === 0x04034b50) {
          const lNameLen = view.getUint16(localOffset + 26, true);
          const lExtraLen = view.getUint16(localOffset + 28, true);
          const dataStart = localOffset + 30 + lNameLen + lExtraLen;
          const dataEnd = dataStart + compSize;
          if (dataEnd <= bytes.length) {
            files.set(name, { method, data: bytes.subarray(dataStart, dataEnd) });
          }
        }
        pos += 46 + nameLen + extraLen + commentLen;
      }
    } else {
      let offset = 0;
      while (offset + 30 < bytes.length) {
        if (view.getUint32(offset, true) !== 0x04034b50) break;
        const method = view.getUint16(offset + 8, true);
        const compSize = view.getUint32(offset + 18, true);
        const nameLen = view.getUint16(offset + 26, true);
        const extraLen = view.getUint16(offset + 28, true);
        const name = dec.decode(bytes.subarray(offset + 30, offset + 30 + nameLen));
        const dataStart = offset + 30 + nameLen + extraLen;
        const dataEnd = dataStart + compSize;
        if (dataEnd <= bytes.length) {
          files.set(name, { method, data: bytes.subarray(dataStart, dataEnd) });
        }
        offset = dataEnd;
      }
    }

    const sheetEntry =
      files.get("xl/worksheets/sheet1.xml") ||
      Array.from(files.entries()).find(([k]) => k.startsWith("xl/worksheets/sheet") && k.endsWith(".xml"))?.[1];
    if (!sheetEntry) throw new Error("No worksheet found inside .xlsx archive");

    let sharedStrings: string[] = [];
    const ssEntry = files.get("xl/sharedStrings.xml");
    if (ssEntry) {
      const ssXml = await inflateEntry(ssEntry.method, ssEntry.data);
      const ssDoc = new DOMParser().parseFromString(ssXml, "text/xml");
      sharedStrings = Array.from(ssDoc.getElementsByTagName("si")).map((si) =>
        Array.from(si.getElementsByTagName("t")).map((t) => t.textContent || "").join(""),
      );
    }

    const sheetXml = await inflateEntry(sheetEntry.method, sheetEntry.data);
    const sheetDoc = new DOMParser().parseFromString(sheetXml, "text/xml");
    const colIdxOf = (ref: string) => {
      const letters = ref.replace(/[^A-Z]/gi, "").toUpperCase();
      let idx = 0;
      for (let i = 0; i < letters.length; i += 1) {
        idx = idx * 26 + (letters.charCodeAt(i) - 64);
      }
      return Math.max(0, idx - 1);
    };

    const grid: string[][] = [];
    Array.from(sheetDoc.getElementsByTagName("row")).forEach((rowEl) => {
      const cells: string[] = [];
      Array.from(rowEl.getElementsByTagName("c")).forEach((cEl) => {
        const ref = cEl.getAttribute("r") || "";
        const cIdx = ref ? colIdxOf(ref) : cells.length;
        const type = cEl.getAttribute("t") || "";
        const vText = cEl.getElementsByTagName("v")[0]?.textContent || "";
        const inlineText = cEl.getElementsByTagName("t")[0]?.textContent || "";
        const val =
          type === "s" ? (sharedStrings[Number(vText)] ?? "") : type === "inlineStr" ? inlineText : vText || inlineText;
        cells[cIdx] = String(val).trim();
      });
      if (cells.some(Boolean)) grid.push(cells);
    });
    return grid;
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith(".xlsx")) {
      try {
        const buf = await file.arrayBuffer();
        const grid = await parseXlsxBuffer(buf);
        if (grid.length < 2) {
          toast.error("Excel workbook needs a header row and at least one student row.");
          return;
        }
        const headers = grid[0];
        const parsed = grid.slice(1).map((cells) =>
          Object.fromEntries(headers.map((h, i) => [h, cells[i] || ""])),
        );
        setRawHeaders(headers);
        setRawRows(parsed);
        setColMap(autoDetectMapping(headers));
        setFileName(file.name);
        toast.success(`Parsed ${parsed.length} row(s) from ${file.name}`);
      } catch {
        toast.error("Could not read this .xlsx workbook. Try saving as CSV or Excel .xls template.");
      }
      return;
    }
    const text = await file.text();
    parseSpreadsheetText(text, file.name);
  }

  function confirmImport() {
    if (!mappedPreview.length) return;
    if (!colMap.full_name || !colMap.email || !colMap.school || !colMap.grade) {
      toast.error("Map all required fields (Name, Email, Institution, Class) before importing.");
      return;
    }
    const result = bulkImportByME(
      mappedPreview,
      fileName || "bulk-import.csv",
      (user as { full_name?: string })?.full_name || "M&E Coordinator",
    );
    refresh();
    setRawHeaders([]);
    setRawRows([]);
    setFileName("");
    toast.success(
      `Imported ${result.created.length} records into Registration Base (${result.duplicates} duplicate / ${result.discrepancies} discrepancy flagged).`,
    );
  }

  function downloadFailedPreview() {
    const failed = mappedPreview.filter((r) => r._duplicate || r._missing);
    if (!failed.length) {
      toast.info("No failed or duplicate rows in current preview.");
      return;
    }
    downloadTableCsv(
      `failed-import-rows-${fileName || "preview"}`,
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
    discardDuplicateStudent(student.id, (user as { full_name?: string })?.full_name || "M&E Coordinator");
    refresh();
    toast.success(`Discarded duplicate entry ${student.student_ref} so Registration Base stays accurate.`);
  }

  function handleBulkDocumentFiles(fileNames: string[]) {
    if (!canUploadDocs) {
      toast.error("ID document uploads are restricted for M&E in Super Admin RBAC Permissions.");
      return;
    }
    if (!fileNames.length) return;
    const res = bulkMatchDocumentsToStudents(
      fileNames,
      bulkDocType,
      (user as { full_name?: string })?.full_name || "M&E Coordinator",
    );
    setDocMatchResult(res);
    refresh();
    toast.success(`Matched ${res.matchedCount} ID document(s) against student records.`);
  }

  const templateCols = [
    { key: "student_name", label: "student_name" },
    { key: "email_address", label: "email_address" },
    { key: "institution", label: "institution" },
    { key: "district_name", label: "district_name" },
    { key: "block_name", label: "block_name" },
    { key: "class_grade", label: "class_grade" },
    { key: "mobile", label: "mobile" },
  ];
  const templateSampleRows = [
    {
      student_name: "Kyrshanlang Marwein",
      email_address: "kyrshan.marwein@student.demo",
      institution: "Mylliem Higher Secondary School",
      district_name: "East Khasi Hills",
      block_name: "Mylliem",
      class_grade: "Class XI",
      mobile: "9863011223",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="M&E · Bulk upload & data quality"
        title="Bulk upload, mapping & data quality"
        description="Upload Excel/CSV sheets, map columns, validate duplicates or missing fields, download failed rows and audit correction history."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => downloadTableCsv("avenues-me-template", templateCols, templateSampleRows)}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> CSV template
            </Button>
            <Button variant="outline" size="sm" onClick={() => downloadTableExcel("avenues-me-template", "Student Template", templateCols, templateSampleRows)}>
              <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" /> Excel template (.xls)
            </Button>
          </div>
        }
      />

      <SectionCard
        title="1. Upload Excel / CSV & map columns"
        description="Rows matching existing emails/phones or missing required fields are automatically flagged; download failed rows anytime."
        action={
          <Button size="sm" variant="outline" onClick={() => parseSpreadsheetText(SAMPLE_CSV, "sample-ekh-batch.csv")}>
            <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" /> Load sample batch (with 1 duplicate)
          </Button>
        }
      >
        <div className="space-y-4">
          {!canImport && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Bulk import is currently restricted for M&amp;E in Super Admin RBAC Permissions.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Input
              aria-label="Upload student CSV or Excel XML"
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
                <p className="text-xs font-semibold">2. Column mapping · {fileName}</p>
                <p className="text-[11px] text-muted-foreground">Verify which spreadsheet columns correspond to Student fields:</p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {TARGET_FIELDS.map((field) => (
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
                <p className="text-xs font-semibold">
                  3. Validation preview ({mappedPreview.length} rows ·{" "}
                  <span className="text-destructive">
                    {mappedPreview.filter((r) => r._duplicate || r._missing).length} failed/duplicate
                  </span>
                  )
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={downloadFailedPreview}>
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Failed records CSV
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { setRawHeaders([]); setRawRows([]); }}>
                    Clear
                  </Button>
                  <Button size="sm" onClick={confirmImport}>
                    <FileUp className="mr-1.5 h-3.5 w-3.5" /> Confirm import to Registration Base
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="py-2">#</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>School</th>
                      <th>Class</th>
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
                        <td>{r.grade || "—"}</td>
                        <td>
                          {r._duplicate ? (
                            <Badge variant="destructive">Duplicate email</Badge>
                          ) : r._missing ? (
                            <Badge variant="destructive">{r._reason}</Badge>
                          ) : (
                            <Badge variant="default">Valid</Badge>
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

      {/* Bulk ID Document Matching */}
      <SectionCard
        title="2. Bulk identification document upload & student matching"
        description="Upload multiple student ID documents; files named with a student reference (e.g. ekh-2026-001-id.pdf) automatically match to the correct student."
        action={
          <Button
            size="sm"
            variant="outline"
            disabled={!canUploadDocs}
            onClick={() => handleBulkDocumentFiles(["ekh-2026-001-school-id.pdf", "ekh-2026-006-bonafide.pdf", "unmatched-scan.jpg"])}
          >
            <FileCheck2 className="mr-1.5 h-3.5 w-3.5" /> Demo sample 3-file match
          </Button>
        }
      >
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <select
            aria-label="Bulk document type"
            disabled={!canUploadDocs}
            value={bulkDocType}
            onChange={(e) => setBulkDocType(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-2.5"
          >
            <option value="School ID Card">School ID Card</option>
            <option value="Aadhaar / Govt ID">Aadhaar / Govt ID</option>
            <option value="Institution Bonafide Letter">Institution Bonafide Letter</option>
          </select>
          <Input
            type="file"
            multiple
            disabled={!canUploadDocs}
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={(e) => {
              const names = Array.from(e.target.files || []).map((f) => f.name);
              handleBulkDocumentFiles(names);
            }}
            className="max-w-sm"
          />
          {docMatchResult && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">Matched: {docMatchResult.matchedCount}</Badge>
              {docMatchResult.unmatched.length > 0 && (
                <Badge variant="destructive">Unmatched: {docMatchResult.unmatched.join(", ")}</Badge>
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
                        {row.verification_note || "Duplicate or exception flagged"} · {row.school}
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
                          !row.school?.trim() && "Institution",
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
