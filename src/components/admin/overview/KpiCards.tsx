import {
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileText,
  FolderOpen,
  UploadCloud,
  Users,
  Wrench,
} from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { StatCard } from "@/components/common/StatCard";
import { num, pct } from "@/lib/admin-model";
import { formatDate } from "@/lib/format";

export function KpiCards() {
  const { dataset, summary } = useAdmin();
  if (!summary) return null;
  const dates = dataset.students.map((student) => student.registration_date).filter(Boolean).sort();
  const period = dates.length
    ? `${formatDate(dates[0], "d MMM yyyy")} – ${formatDate(dates[dates.length - 1], "d MMM yyyy")}`
    : "No dated records";

  return (
    <div className="avenues-grid-kpi">
      <StatCard
        to="/admin/students"
        tone="info"
        label="Total student records"
        value={num(summary.total)}
        hint={`Assigned scope · ${dataset.scope.label}`}
        icon={Users}
      />
      <StatCard
        to="/admin/students"
        search={{ quality: "corrected" }}
        tone="violet"
        label="Records reviewed"
        value={num(summary.reviewed)}
        hint="Students with a recorded review or correction"
        icon={ClipboardCheck}
      />
      <StatCard
        to="/admin/students"
        search={{ quality: "needs_correction" }}
        tone="caution"
        label="Pending data corrections"
        value={num(summary.pendingCorrections)}
        hint="Missing, incorrect, returned or review-flagged"
        icon={Wrench}
      />
      <StatCard
        to="/admin/students"
        search={{ quality: "corrected" }}
        tone="positive"
        label="Corrections completed"
        value={num(summary.correctionsCompleted)}
        hint="Correction groups recorded in history"
        icon={CheckCircle2}
      />
      <StatCard
        to="/admin/uploads"
        tone={summary.uploadsWithErrors ? "caution" : "ember"}
        label="Bulk uploads processed"
        value={num(summary.uploads)}
        hint={`${summary.uploadsWithErrors} batch(es) with validation errors`}
        icon={UploadCloud}
      />
      <StatCard
        to="/admin/verify"
        tone="info"
        label="Registration Base"
        value={num(summary.registrationBase)}
        hint="All submitted registrations"
        icon={Database}
      />
      <StatCard
        to="/admin/verify"
        tone="positive"
        label="Programme Base"
        value={num(summary.programmeBase)}
        hint={`${pct(summary.programmeBase, summary.registrationBase)}% of Registration Base`}
        icon={FolderOpen}
      />
      <StatCard
        to="/admin/reports"
        tone="neutral"
        label="Permitted reports generated"
        value={num(summary.reportsGenerated)}
        hint={`Data period ${period}`}
        icon={FileText}
      />
    </div>
  );
}
