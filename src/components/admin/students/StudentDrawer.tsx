import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { QualityChip } from "@/components/admin/bits";
import { StudentDetail } from "@/components/admin/students/StudentDetail";
import { CorrectionForm } from "@/components/admin/students/CorrectionForm";
import { ChangeHistory } from "@/components/admin/students/ChangeHistory";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "record", label: "Record" },
  { key: "correct", label: "Correct record" },
  { key: "history", label: "Change history" },
];

export function StudentDrawer({ student, onClose }) {
  const { dataset } = useAdmin();
  const [tab, setTab] = useState("record");
  const corrections = dataset.corrections.filter((row) => row.student_ref === student.ref);

  useEffect(() => {
    setTab("record");
  }, [student.id]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Close record" onClick={onClose} className="absolute inset-0 bg-ink/40" />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-[600px] flex-col border-l border-border bg-background">
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-primary">Student record</p>
            <h2 className="truncate font-heading text-[16px] font-semibold">{student.name || "Unnamed record"}</h2>
            <p className="mt-0.5 text-[10.5px] text-muted-foreground">
              {student.ref} · {student.institution}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <QualityChip status={student.quality.status} />
              <span className="text-[10px] text-muted-foreground">{student.verification_label}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student record"
            className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-border px-3 py-1.5">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                tab === item.key ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
              {item.key === "history" && corrections.length > 0 && (
                <span className="ml-1 text-[9.5px] tabular-nums text-muted-foreground">({corrections.length})</span>
              )}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {tab === "record" && <StudentDetail student={student} corrections={corrections} />}
          {tab === "correct" && <CorrectionForm student={student} onSaved={() => setTab("history")} />}
          {tab === "history" && <ChangeHistory corrections={corrections} />}
        </div>
      </div>
    </div>
  );
}