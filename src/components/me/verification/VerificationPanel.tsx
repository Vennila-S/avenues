"use client";

import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileUp, Loader2, RotateCcw, ShieldAlert } from "lucide-react";
import { useServerFn } from "@/lib/useServerFn";
import {
  flagException,
  openForReview,
  returnStudent,
  uploadIdDocument,
  verifyStudent,
} from "@/lib/me-fns";
import { useMe } from "@/components/me/MeProvider";
import { QualityChip, VerificationChip } from "@/components/admin/bits";
import { Note, btn } from "@/components/client/ui";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const inputCls =
  "h-8 w-full rounded-md border border-input bg-background px-2 text-[11.5px] focus:outline-none focus:ring-2 focus:ring-ring/30";
const areaCls =
  "min-h-[72px] w-full rounded-md border border-input bg-background px-2 py-1.5 text-[11.5px] focus:outline-none focus:ring-2 focus:ring-ring/30";

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/50 py-1.5 last:border-0">
      <dt className="text-[10.5px] text-muted-foreground">{label}</dt>
      <dd className="max-w-[60%] text-right text-[11px] font-medium">{value || "—"}</dd>
    </div>
  );
}

export function VerificationPanel({ student: initial, onClose }) {
  const { refresh, dataset } = useMe();
  const student = dataset?.students?.find((row) => row.id === initial.id) || initial;
  const doOpen = useServerFn(openForReview);
  const doVerify = useServerFn(verifyStudent);
  const doReturn = useServerFn(returnStudent);
  const doException = useServerFn(flagException);
  const doUpload = useServerFn(uploadIdDocument);
  const fileInput = useRef(null);

  const [note, setNote] = useState("");
  const [reason, setReason] = useState(initial.return_reason || "");
  const [exceptionReason, setExceptionReason] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);
  const [mode, setMode] = useState("review");

  const canAct = !["verified", "returned", "exception"].includes(student.verification) || student.quality?.reverification;
  const isVerified = student.verification === "verified" && student.programme_base;
  const docs = student.id_documents || [];

  const run = async (key, fn) => {
    setBusy(key);
    setError("");
    try {
      const result = await fn();
      await refresh();
      setDone({ key, result });
    } catch (err) {
      setError(err?.message || "The action could not be completed.");
    } finally {
      setBusy("");
    }
  };

  if (done) {
    const messages = {
      opened: "Record opened for M&E review.",
      verified: "Student verified and added to the Programme Base.",
      returned: "Registration returned to Admin for correction. It remains outside the Programme Base.",
      exception: "Record flagged as a registration exception.",
      document: "Identification document attached to the student record.",
    };
    return (
      <div className="space-y-3 p-4">
        <Note tone="positive" title="Action completed">
          {messages[done.key] || "Update saved."}
        </Note>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn.primary} onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className={btn.ghost}
            onClick={() => {
              setDone(null);
              setMode("review");
            }}
          >
            Stay on record
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex max-h-[85vh] flex-col">
      <div className="border-b border-border px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-heading text-[15px] font-semibold">{student.name}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {student.ref} · {student.institution} · {student.block}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <VerificationChip student={student} />
            <QualityChip status={student.quality?.status} />
            {student.programme_base ? (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                Programme Base
              </span>
            ) : (
              <span className="rounded-full border border-border bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                Registration Base only
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid flex-1 gap-0 overflow-y-auto lg:grid-cols-2">
        <div className="space-y-3 border-b border-border p-4 lg:border-b-0 lg:border-r">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Submitted details</p>
          <dl>
            <Row label="Class / year" value={student.grade} />
            <Row label="Cohort" value={student.cohort} />
            <Row label="Gender" value={student.gender} />
            <Row label="Date of birth" value={student.dob} />
            <Row label="Phone" value={student.phone} />
            <Row label="Email" value={student.email} />
            <Row label="Registered" value={formatDate(student.registration_date)} />
            <Row label="Verified on" value={formatDate(student.verified_on)} />
          </dl>

          {(student.quality?.missing?.length > 0 || student.quality?.issues?.length > 0 || student.return_reason) && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-900">
              <p className="flex items-center gap-1.5 font-medium">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> Flags & discrepancies
              </p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                {(student.quality?.missing || []).map((item) => (
                  <li key={item}>Missing: {item}</li>
                ))}
                {(student.quality?.issues || []).map((issue) => (
                  <li key={issue.code || issue.label}>{issue.label}</li>
                ))}
                {student.return_reason && <li>Previous return: {student.return_reason}</li>}
              </ul>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Identification documents
              </p>
              <button type="button" className={btn.outline} onClick={() => fileInput.current?.click()} disabled={busy === "document"}>
                {busy === "document" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
                Upload ID
              </button>
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                className="sr-only"
                aria-label="Upload identification document"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  run("document", () =>
                    doUpload({
                      data: {
                        studentId: student.id,
                        fileName: file.name,
                        fileType: file.type || "file",
                        note: "Identification document",
                      },
                    }),
                  );
                  event.target.value = "";
                }}
              />
            </div>
            {docs.length === 0 ? (
              <p className="mt-2 text-[11px] text-muted-foreground">
                No documents attached yet. M&E uploads identification documents against the student record.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {docs.map((doc) => (
                  <li key={doc.id} className="rounded-md border border-border bg-secondary/40 px-2.5 py-1.5 text-[11px]">
                    <p className="font-medium">{doc.file_name}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {doc.uploaded_by} · {formatDateTime(doc.uploaded_at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-3 p-4">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Verification actions</p>

          {error && (
            <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-800">
              {error}
            </p>
          )}

          {isVerified && !student.quality?.reverification ? (
            <Note tone="positive" title="Already in Programme Base">
              This student&apos;s details and eligibility have been verified. Further eligibility changes by Admin will reopen
              M&E review.
            </Note>
          ) : student.verification === "returned" ? (
            <Note tone="caution" title="Awaiting Admin correction">
              This registration was returned. Admin must correct the flagged details before M&E can verify again.
            </Note>
          ) : student.verification === "exception" ? (
            <Note tone="critical" title="Registration exception">
              This record is held as an exception and is not counted in the Programme Base.
            </Note>
          ) : (
            <>
              {student.verification === "pending" && (
                <button
                  type="button"
                  className={btn.outline}
                  disabled={Boolean(busy)}
                  onClick={() => run("opened", () => doOpen({ data: { studentId: student.id } }))}
                >
                  {busy === "opened" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  Open for review
                </button>
              )}

              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: "review", label: "Verify" },
                  { key: "return", label: "Return" },
                  { key: "exception", label: "Exception" },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setMode(item.key)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[10.5px] font-medium",
                      mode === item.key
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {mode === "review" && (
                <div className="space-y-2 rounded-lg border border-border bg-secondary/30 p-3">
                  <p className="text-[11.5px] font-medium">Verify into Programme Base</p>
                  <p className="text-[10.5px] leading-snug text-muted-foreground">
                    Confirm details and eligibility. Only verified students update the Programme Base count.
                  </p>
                  <label className="block">
                    <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">
                      Verification note (optional)
                    </span>
                    <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Documents reviewed" />
                  </label>
                  <button
                    type="button"
                    className={btn.primary}
                    disabled={!canAct || Boolean(busy)}
                    onClick={() =>
                      run("verified", () => doVerify({ data: { studentId: student.id, note } }))
                    }
                  >
                    {busy === "verified" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    Verify & add to Programme Base
                  </button>
                </div>
              )}

              {mode === "return" && (
                <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                  <p className="text-[11.5px] font-medium text-amber-950">Return for correction</p>
                  <p className="text-[10.5px] leading-snug text-amber-900/80">
                    Admin corrects the record. The student stays outside the Programme Base until M&E verifies again.
                  </p>
                  <label className="block">
                    <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-amber-900/70">
                      Return reason
                    </span>
                    <textarea
                      className={areaCls}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Describe what must be corrected"
                    />
                  </label>
                  <button
                    type="button"
                    className={btn.outline}
                    disabled={!canAct || Boolean(busy)}
                    onClick={() =>
                      run("returned", () => doReturn({ data: { studentId: student.id, reason } }))
                    }
                  >
                    {busy === "returned" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                    Return to Admin
                  </button>
                </div>
              )}

              {mode === "exception" && (
                <div className="space-y-2 rounded-lg border border-rose-200 bg-rose-50/60 p-3">
                  <p className="text-[11.5px] font-medium text-rose-950">Flag as exception</p>
                  <p className="text-[10.5px] leading-snug text-rose-900/80">
                    Use when the registration is not eligible for verification as submitted.
                  </p>
                  <label className="block">
                    <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.13em] text-rose-900/70">
                      Exception reason
                    </span>
                    <textarea
                      className={areaCls}
                      value={exceptionReason}
                      onChange={(e) => setExceptionReason(e.target.value)}
                      placeholder="Why this record is an exception"
                    />
                  </label>
                  <button
                    type="button"
                    className={btn.outline}
                    disabled={!canAct || Boolean(busy)}
                    onClick={() =>
                      run("exception", () =>
                        doException({ data: { studentId: student.id, reason: exceptionReason } }),
                      )
                    }
                  >
                    {busy === "exception" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldAlert className="h-3.5 w-3.5" />}
                    Mark exception
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex justify-end border-t border-border px-4 py-2.5">
        <button type="button" className={btn.ghost} onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
