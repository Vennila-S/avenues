import { Link } from "@/lib/router";
import { useAdmin } from "@/components/admin/AdminProvider";
import { SectionCard } from "@/components/common/SectionCard";
import { InsetList, InsetListItem } from "@/components/common/InsetList";
import { Chip, Empty } from "@/components/client/ui";
import { BATCH_LABEL, BATCH_TONE, TASK_TONE } from "@/components/admin/bits";
import { TASK_STATUS_LABEL } from "@/lib/admin-model";
import { formatDate, formatDateTime } from "@/lib/format";

export function OpsActivity() {
  const { dataset } = useAdmin();
  const corrections = dataset.corrections.slice(0, 4);
  const batches = dataset.batches.slice(0, 4);
  const reports = dataset.reports.slice(0, 4);
  const tasks = dataset.tasks.filter((task) => ["open", "in_progress"].includes(task.status)).slice(0, 4);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <SectionCard title="Recent record corrections" description="Your activity on student data">
        {corrections.length === 0 ? (
          <Empty title="No corrections recorded yet" description="Corrections you save appear here with the reason and the previous value." />
        ) : (
          <InsetList>
            {corrections.map((row) => (
              <InsetListItem key={row.id}>
                <p className="text-[11.5px] font-semibold text-[#4A2410]">
                  {row.student_name || row.student_ref} · {row.field_label}
                </p>
                <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                  {row.previous || "blank"} → {row.next || "blank"} · {row.reason}
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">{formatDateTime(row.at)}</p>
              </InsetListItem>
            ))}
          </InsetList>
        )}
      </SectionCard>

      <SectionCard
        title="Recent bulk uploads"
        description="Import batches in your scope"
        action={
          <Link to="/admin/uploads" className="text-xs font-medium text-primary hover:underline">
            Upload history →
          </Link>
        }
      >
        {batches.length === 0 ? (
          <Empty title="No bulk upload batches are available." description="Upload a CSV or Excel file to compile student data." />
        ) : (
          <InsetList>
            {batches.map((batch) => (
              <InsetListItem key={batch.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] font-semibold text-[#4A2410]">{batch.file_name}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {batch.imported} imported · {batch.failed} failed · {formatDate(batch.uploaded_at, "d MMM")}
                  </p>
                </div>
                <Chip tone={BATCH_TONE[batch.status]}>{BATCH_LABEL[batch.status]}</Chip>
              </InsetListItem>
            ))}
          </InsetList>
        )}
      </SectionCard>

      <SectionCard
        title="Operational tasks"
        description="Assigned to you"
        action={
          <Link to="/admin/records" search={{ tab: "tasks" }} className="text-xs font-medium text-primary hover:underline">
            Open tasks →
          </Link>
        }
      >
        {tasks.length === 0 ? (
          <Empty title="No operational tasks are open" description="New tasks appear here when they are assigned to your account." />
        ) : (
          <InsetList>
            {tasks.map((task) => (
              <InsetListItem key={task.id} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-semibold leading-snug text-[#4A2410]">{task.title}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {task.due_date ? `Due ${formatDate(task.due_date, "d MMM yyyy")}` : "No due date"}
                  </p>
                </div>
                <Chip tone={TASK_TONE[task.status]}>{TASK_STATUS_LABEL[task.status]}</Chip>
              </InsetListItem>
            ))}
          </InsetList>
        )}
      </SectionCard>

      <SectionCard
        title="Recently generated reports"
        description="Permitted reporting history"
        action={
          <Link to="/admin/reports" className="text-xs font-medium text-primary hover:underline">
            Reports →
          </Link>
        }
      >
        {reports.length === 0 ? (
          <Empty title="No reports generated yet" description="Generate a permitted report to see it recorded here." />
        ) : (
          <InsetList>
            {reports.map((report) => (
              <InsetListItem key={report.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] font-semibold text-[#4A2410]">{report.name}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {report.records} records · {report.formats || "—"} · {formatDate(report.at, "d MMM yyyy")}
                  </p>
                </div>
                <Chip tone={report.status === "failed" ? "critical" : "positive"}>{report.status}</Chip>
              </InsetListItem>
            ))}
          </InsetList>
        )}
      </SectionCard>
    </div>
  );
}
