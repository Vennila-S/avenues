"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import { SuperAdminProvider } from "@/components/super-admin/SuperAdminProvider";
import SuperAdminContentView from "@/views/super-admin/SuperAdminContentView";
import { AdminRbacGate } from "@/components/admin/AdminRbacGate";
import { PageHeader } from "@/components/common/PageHeader";
import { Chip, Panel } from "@/components/counsellor/ui";
import { useAuth } from "@/lib/AuthContext";
import { getMockStore, persistMockStore } from "@/lib/mockData";
import { hasRbacPermission } from "@/lib/rbac";
import { workspaceOf } from "@/lib/workspaces";
import {
  clearUploadedContent,
  CONTENT_KIND_META,
  downloadContentTemplate,
  exportCurrentContent,
  getContentRows,
  hasUploadedContent,
  parseContentCsv,
  saveUploadedContent,
  type ContentRow,
  type CounsellorContentKind,
} from "@/lib/counsellor-content";
import { cn } from "@/lib/utils";

const KINDS: CounsellorContentKind[] = [
  "scholarship",
  "entrance",
  "career",
  "college",
  "overseas",
  "resource",
];

export default function AdminContentLibraryPage() {
  const { user } = useAuth();
  const role = workspaceOf(user);
  const canEditContent = hasRbacPermission(role, "content_library", "edit");
  const hasFullPower = hasRbacPermission(role, "content_library", "approve");
  const [kind, setKind] = useState<CounsellorContentKind>("scholarship");
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [uploaded, setUploaded] = useState(false);
  const [message, setMessage] = useState("");
  const [parsing, setParsing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const meta = CONTENT_KIND_META[kind];

  const refresh = useCallback(() => {
    setRows(getContentRows(kind));
    setUploaded(hasUploadedContent(kind));
  }, [kind]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const previewCols = useMemo(() => meta.fields.slice(0, 4).map((f) => f.key), [meta]);

  if (hasFullPower) {
    return (
      <AdminRbacGate resourceKey="content_library" title="Content & question bank">
        <SuperAdminProvider allowDelegatedAdmin>
          <SuperAdminContentView />
        </SuperAdminProvider>
      </AdminRbacGate>
    );
  }

  return (
    <AdminRbacGate resourceKey="content_library" title="Content library uploads">
    <div className="space-y-4">
      <PageHeader
        eyebrow="Content library"
        title="Counsellor content uploads"
        description="Admin uploads the same field templates counsellors browse (scholarships, entrance, libraries, resources). Export downloads the current form as CSV."
      />

      <div className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setKind(k);
              setMessage("");
            }}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors",
              kind === k
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:border-primary/40",
            )}
          >
            {CONTENT_KIND_META[k].title}
          </button>
        ))}
      </div>

      <Panel
        eyebrow="Upload / export"
        title={meta.title}
        description={meta.description}
        action={
          <Chip tone={uploaded ? "positive" : "caution"}>
            {uploaded ? "Uploaded override" : "Seed mock"} · {rows.length} rows
          </Chip>
        }
      >
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              downloadContentTemplate(kind);
              setMessage(`Template downloaded: ${meta.fileStem}-template.csv`);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium hover:border-primary/40"
          >
            <Download className="h-3.5 w-3.5" /> Export template
          </button>
          <button
            type="button"
            onClick={() => {
              exportCurrentContent(kind, rows);
              setMessage(`Exported ${rows.length} current row(s).`);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium hover:border-primary/40"
          >
            <Download className="h-3.5 w-3.5" /> Export current
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              void (async () => {
                setParsing(true);
                try {
                  const parsed = await parseContentCsv(kind, file);
                  if (!parsed.length) {
                    setMessage("No rows found. Check CSV headers match the template.");
                    return;
                  }
                  saveUploadedContent(kind, parsed);
                  const store = getMockStore();
                  if (store._superAdmin?.auditTrail) {
                    store._superAdmin.auditTrail.unshift({
                      id: `aud-${Date.now()}`,
                      actor: (user as { full_name?: string })?.full_name || "Admin",
                      role: workspaceOf(user) === "super_admin" ? "Super Admin" : "Admin",
                      action: `Uploaded ${meta.title} CSV`,
                      action_type: "bulk_upload",
                      target: `${parsed.length} rows`,
                      district: "East Khasi Hills",
                      institution: "Programme-wide",
                      status: "applied",
                      detail: `Updated shared ${kind} library catalogue`,
                      timestamp: new Date().toISOString(),
                    });
                    persistMockStore(store);
                  }
                  refresh();
                  setMessage(`Uploaded ${parsed.length} row(s). Counsellors and Students will see this catalogue.`);
                } catch {
                  setMessage("Could not parse CSV.");
                } finally {
                  setParsing(false);
                }
              })();
            }}
          />
          <button
            type="button"
            disabled={parsing || !canEditContent}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-3 py-1.5 text-[11.5px] font-medium text-primary disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" /> {parsing ? "Parsing…" : "Upload CSV"}
          </button>
          {uploaded && canEditContent ? (
            <button
              type="button"
              onClick={() => {
                clearUploadedContent(kind);
                refresh();
                setMessage("Reset to seed mock data.");
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-[11.5px] font-medium text-muted-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset mock
            </button>
          ) : null}
        </div>
        {message ? <p className="mt-3 text-[11.5px] text-muted-foreground">{message}</p> : null}

        <div className="mt-4 overflow-x-auto rounded-lg border border-border">
          <table className="min-w-full text-left text-[11.5px]">
            <thead className="bg-secondary/50 text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
              <tr>
                {previewCols.map((key) => (
                  <th key={key} className="px-3 py-2 font-semibold">
                    {meta.fields.find((f) => f.key === key)?.label || key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 10).map((row) => (
                <tr key={row.id} className="border-t border-border">
                  {previewCols.map((key) => (
                    <td key={key} className="max-w-[220px] truncate px-3 py-2" title={row[key]}>
                      {row[key] || "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <details className="mt-4 rounded-lg border border-border bg-secondary/20 p-3">
          <summary className="cursor-pointer text-[12px] font-medium">
            All {meta.fields.length} template fields
          </summary>
          <ul className="mt-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {meta.fields.map((f) => (
              <li key={f.key} className="text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">{f.label}</span>
                <span className="ml-1 opacity-70">({f.excelHeader})</span>
              </li>
            ))}
          </ul>
        </details>
      </Panel>
    </div>
    </AdminRbacGate>
  );
}
