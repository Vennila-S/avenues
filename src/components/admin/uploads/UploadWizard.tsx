import { useRef, useState } from "react";
import { useServerFn } from "@/lib/useServerFn";
import { Download, Loader2, UploadCloud } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { createUploadBatch, parseSpreadsheet } from "@/lib/admin-fns";
import { useAdmin } from "@/components/admin/AdminProvider";
import { Chip, Note, btn } from "@/components/client/ui";
import { MappingTable } from "@/components/admin/uploads/MappingTable";
import { ValidationPreview } from "@/components/admin/uploads/ValidationPreview";
import { applyMapping, contextFor, errorRows, summarise, validateUpload } from "@/lib/admin-upload";
import { TEMPLATE_FIELDS, autoMap, parseCsv, templateCsv } from "@/lib/admin-model";
import { downloadCsv } from "@/lib/client-export";

const REQUIRED_FIELDS = TEMPLATE_FIELDS.filter((field) => field.required);
const STEP_LABELS = ["Select file", "Map columns", "Validate", "Preview", "Confirm"];

function missingRequired(mapping) {
  const mapped = Object.values(mapping).filter(Boolean);
  return REQUIRED_FIELDS.filter((field) => !mapped.includes(field.key)).map((field) => field.label);
}

function triggerDownload(text, filename) {
  const blob = new Blob([`\ufeff${text}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function UploadWizard() {
  const { dataset, refresh } = useAdmin();
  const createBatch = useServerFn(createUploadBatch);
  const readSpreadsheet = useServerFn(parseSpreadsheet);
  const fileInput = useRef(null);

  const [step, setStep] = useState(1);
  const [file, setFile] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [raw, setRaw] = useState([]);
  const [mapping, setMapping] = useState({});
  const [validated, setValidated] = useState([]);
  const [summary, setSummary] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [excelNote, setExcelNote] = useState(false);

  const reset = () => {
    setStep(1);
    setFile(null);
    setHeaders([]);
    setRaw([]);
    setMapping({});
    setValidated([]);
    setSummary(null);
    setResult(null);
    setBusy("");
    setError("");
    setExcelNote(false);
  };

  const readFile = async (selected) => {
    setError("");
    setExcelNote(false);
    setBusy("read");
    try {
      if (/\.csv$/i.test(selected.name)) {
        const text = await selected.text();
        const parsed = parseCsv(text);
        if (!parsed.headers.length) throw new Error("The file appears to be empty.");
        setRaw(parsed.rows);
        setHeaders(parsed.headers);
        setMapping(autoMap(parsed.headers));
      } else if (/\.(xlsx|xls)$/i.test(selected.name)) {
        const uploaded = await base44.integrations.Core.UploadPrivateFile({ file: selected });
        const parsed = await readSpreadsheet({ data: { fileUri: uploaded.file_uri, fileName: selected.name } });
        if (!parsed.rows.length) throw new Error("No rows could be read from the spreadsheet.");
        const keys = Object.keys(parsed.rows[0]);
        setRaw(parsed.rows);
        setHeaders(keys);
        setMapping(Object.fromEntries(keys.map((key) => [key, key])));
        setExcelNote(true);
      } else {
        throw new Error("Only Excel (.xlsx) and CSV (.csv) files are supported.");
      }
      setFile({ name: selected.name, size: selected.size, type: selected.type || "" });
      setStep(2);
    } catch (err) {
      setError(err?.message || "The file could not be read.");
    } finally {
      setBusy("");
    }
  };

  const runValidation = () => {
    setError("");
    const missing = missingRequired(mapping);
    if (missing.length) {
      setError(`Some required fields are missing. Map ${missing.join(", ")} before proceeding.`);
      return;
    }
    try {
      const rows = applyMapping(raw, mapping);
      const checked = validateUpload(rows, contextFor(dataset));
      setValidated(checked);
      setSummary(summarise(checked));
      setStep(3);
    } catch (err) {
      setError(err?.message || "Validation failed.");
    }
  };

  const confirmImport = async () => {
    setBusy("import");
    setError("");
    try {
      const validRows = validated.filter((row) => row.status === "valid").map((row) => row.values);
      const response = await createBatch({
        data: {
          fileName: file.name,
          fileType: /sheet|excel/i.test(file.type) ? "excel" : "csv",
          fileSize: file.size,
          totalRows: summary.total,
          invalidRows: summary.error,
          duplicateRows: summary.duplicate,
          reviewRows: summary.review,
          rows: validRows,
          errors: errorRows(validated).slice(0, 100),
        },
      });
      setResult(response);
      await refresh();
      setStep(6);
    } catch (err) {
      setError(err?.message || "The import could not be completed.");
    } finally {
      setBusy("");
    }
  };

  const downloadErrors = () => {
    const rows = validated
      .filter((row) => row.status !== "valid")
      .flatMap((row) =>
        row.issues.map((issue) => ({
          row: row.row,
          field: issue.field,
          value: row.values.student_reference || "",
          message: issue.message,
        })),
      );
    downloadCsv(
      "Import validation",
      {
        name: "Rejected rows",
        level: "Row",
        columns: [
          { key: "row", label: "Row number" },
          { key: "field", label: "Field" },
          { key: "value", label: "Uploaded value" },
          { key: "message", label: "Validation message" },
        ],
        rows,
      },
      [
        ["File", file?.name || ""],
        ["Generated", new Date().toLocaleString("en-IN", { hour12: false })],
        ["Rejected rows", String(rows.length)],
      ],
    );
  };

  if (step === 6 && result) {
    const cards = [
      ["Import batch", result.batch?.batch_id || "—"],
      ["Successfully imported", result.imported || 0],
      ["Skipped (existing reference)", result.skipped || 0],
      ["Failed", result.failed || 0],
      ["Duplicate warnings", summary?.duplicate || 0],
      ["Requiring further review", summary?.review || 0],
    ];
    return (
      <div className="space-y-3">
        <Note tone="positive" title="Import completed">
          Import completed. Review the successfully processed and rejected records in the batch summary.
        </Note>
        <div className="grid gap-2 sm:grid-cols-3">
          {itemsOf(result, summary).map(([label, value]) => (
            <div key={label} className="rounded-lg border border-border bg-card px-3 py-2">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{label}</p>
              <p className="mt-1 font-heading text-[16px] font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
        <p className="text-[10.5px] leading-snug text-muted-foreground">
          Imported students join the Registration Base as submitted registrations. They are not added to the Programme Base
          until M&E verifies them.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={reset} className={btn.primary}>
            Upload another file
          </button>
          <button type="button" onClick={downloadErrors} className={btn.outline}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download rejected rows
          </button>
        </div>
      </div>
    );
  };

  function itemsOf(response, counts) {
    return [
      ["Import batch", response?.batch?.batch_id || "—"],
      ["Successfully imported", response?.imported ?? 0],
      ["Skipped (duplicate reference)", response?.skipped ?? 0],
      ["Failed", response?.failed ?? 0],
      ["Duplicate warnings", counts?.duplicate ?? 0],
      ["Requiring further review", counts?.review ?? 0],
    ];
  }

  return (
    <div className="space-y-3">
      <ol className="flex flex-wrap items-center gap-1.5">
        {STEP_LABELS.map((label, index) => {
          const number = index + 1;
          const state = step === number ? "current" : step > number ? "done" : "todo";
          return (
            <li key={label} className="flex items-center gap-1.5">
              <span
                className={
                  state === "current"
                    ? "flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground"
                    : state === "done"
                      ? "flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white"
                      : "flex h-5 w-5 items-center justify-center rounded-full border border-border text-[10px] font-semibold text-muted-foreground"
                }
              >
                {number}
              </span>
              <span className={state === "current" ? "text-[10.5px] font-semibold" : "text-[10.5px] text-muted-foreground"}>{label}</span>
              {number < STEP_LABELS.length && <span className="text-border">›</span>}
            </li>
          );
        })}
      </ol>

      {error && (
        <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-800">
          {error}
        </p>
      )}

      {step === 1 && (
        <div className="space-y-2">
          <div
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const dropped = event.dataTransfer.files?.[0];
              if (dropped) readFile(dropped);
            }}
            className="rounded-xl border border-dashed border-border bg-secondary/30 px-4 py-8 text-center"
          >
            <UploadCloud className="mx-auto h-6 w-6 text-primary" aria-hidden="true" />
            <p className="mt-2 text-[12.5px] font-medium">Drag and drop your student file here</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Excel (.xlsx) or CSV (.csv), up to 500 rows per batch.</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button type="button" onClick={() => fileInput.current?.click()} className={btn.primary} disabled={busy === "read"}>
                {busy === "read" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
                {busy === "read" ? "Reading file…" : "Browse files"}
              </button>
              <button
                type="button"
                onClick={() => triggerDownload(templateCsv(), "ekh-iyep-student-import-template.csv")}
                className={btn.outline}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download template
              </button>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="sr-only"
              aria-label="Choose a student file"
              onChange={(event) => {
                const selected = event.target.files?.[0];
                if (selected) readFile(selected);
                event.target.value = "";
              }}
            />
          </div>
          <p className="text-[10px] leading-snug text-muted-foreground">
            The template uses the programme's existing student fields. Institutions and blocks must already exist in the
            programme master data.
          </p>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-secondary/40 px-2.5 py-1.5 text-[11px]">
            <span className="font-medium">{file?.name}</span>
            <Chip tone="neutral">{headers.length} columns</Chip>
            <Chip tone="neutral">{raw.length} rows</Chip>
            <button type="button" onClick={reset} className="ml-auto text-[10.5px] font-medium text-primary hover:underline">
              Choose another file
            </button>
          </div>
          {excelNote && (
            <p className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[10.5px] text-sky-800">
              Excel columns were read from the workbook and matched to programme fields. Review the mapping below.
            </p>
          )}
          <MappingTable
            headers={headers}
            mapping={mapping}
            onChange={(header, key) => setMapping((current) => ({ ...current, [header]: key }))}
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={runValidation} className={btn.primary}>
              Validate file
            </button>
            <button type="button" onClick={reset} className={btn.ghost}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {(step === 3 || step === 4) && summary && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            <Chip tone="neutral">{summary.total} rows</Chip>
            <Chip tone="positive">{summary.valid} valid</Chip>
            <Chip tone="critical">{summary.error} with errors</Chip>
            <Chip tone="caution">{summary.duplicate} duplicate</Chip>
            <Chip tone="info">{summary.review} to review</Chip>
          </div>

          {step === 3 && summary.error > 0 && (
            <Note tone="caution" title="Some rows need attention">
              Some required fields are missing or invalid. Review the highlighted rows before proceeding — only valid rows can
              be imported.
            </Note>
          )}
          {step === 3 && summary.duplicate > 0 && (
            <Note tone="caution" title="Potential duplicate student records">
              Potential duplicate student records were identified. Review the existing records before importing.
            </Note>
          )}

          {step === 3 ? (
            <>
              <ValidationPreview validated={validated} summary={summary} onDownloadErrors={downloadErrors} />
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setStep(4)} className={btn.primary}>
                  Continue to review
                </button>
                <button type="button" onClick={() => setStep(2)} className={btn.ghost}>
                  Back to mapping
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  ["Total rows", summary.total],
                  ["Valid rows", summary.valid],
                  ["Invalid rows", summary.error],
                  ["Duplicate warnings", summary.duplicate],
                  ["Requiring review", summary.review],
                  ["Records ready for import", summary.valid],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-border bg-card px-3 py-2">
                    <p className="text-[9.5px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{label}</p>
                    <p className="mt-1 font-heading text-[16px] font-semibold tabular-nums">{value}</p>
                  </div>
                ))}
              </div>
              <Note tone="neutral" title="Confirm before importing">
                Only the {summary.valid} valid row{summary.valid === 1 ? "" : "s"} will be imported. Invalid and duplicate rows
                are never written, and rows matching an existing verified record are held for review.
              </Note>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={confirmImport}
                  disabled={busy === "import" || summary.valid === 0}
                  className={btn.primary}
                >
                  {busy === "import" ? "Importing records…" : `Import ${summary.valid} valid row${summary.valid === 1 ? "" : "s"}`}
                </button>
                <button type="button" onClick={() => setStep(3)} className={btn.ghost}>
                  Back to preview
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}