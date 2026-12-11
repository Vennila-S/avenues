import { useState } from "react";
import { useServerFn } from "@/lib/useServerFn";
import { Loader2 } from "lucide-react";
import { updateAdminTask } from "@/lib/admin-fns";
import { useAdmin } from "@/components/admin/AdminProvider";
import { TASK_TONE } from "@/components/admin/bits";
import { InsetList, InsetListItem } from "@/components/common/InsetList";
import { Chip, Empty } from "@/components/client/ui";
import { TASK_STATUS_LABEL } from "@/lib/admin-model";
import { formatDate } from "@/lib/format";

const STATUSES = ["open", "in_progress", "completed", "blocked"];

export function TaskBoard() {
  const { dataset, refresh } = useAdmin();
  const save = useServerFn(updateAdminTask);
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const change = async (task, status) => {
    setBusy(task.id);
    setError("");
    try {
      await save({ data: { id: task.id, status, completionNote: notes[task.id] || undefined } });
      await refresh();
    } catch (err) {
      setError(err?.message || "The task could not be updated.");
    } finally {
      setBusy("");
    }
  };

  if (dataset.tasks.length === 0) {
    return <Empty title="No operational tasks are assigned" description="Tasks assigned to your Admin account appear here." />;
  }

  return (
    <div className="space-y-2.5">
      {error ? (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-800">
          {error}
        </p>
      ) : null}

      <InsetList>
        {dataset.tasks.map((task) => (
          <InsetListItem key={task.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[12px] font-semibold leading-snug text-[#4A2410]">{task.title}</p>
                <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">{task.detail}</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {task.due_date ? `Due ${formatDate(task.due_date, "d MMM yyyy")}` : "No due date"}
                  {task.completed_on ? ` · Completed ${formatDate(task.completed_on, "d MMM yyyy")}` : ""}
                </p>
                {task.completion_note ? (
                  <p className="mt-1 rounded-lg border border-[#B35D2D]/20 bg-[#FFF8F0] px-2 py-1 text-[10.5px] text-muted-foreground">
                    Completion note: {task.completion_note}
                  </p>
                ) : null}
              </div>
              <Chip tone={TASK_TONE[task.status]}>{TASK_STATUS_LABEL[task.status]}</Chip>
            </div>

            {task.status !== "completed" ? (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <input
                  value={notes[task.id] || ""}
                  onChange={(event) => setNotes((current) => ({ ...current, [task.id]: event.target.value }))}
                  placeholder="Completion note (optional)"
                  className="h-7 min-w-[180px] flex-1 rounded-lg border border-[#B35D2D]/35 bg-white px-2 text-[11px] focus:outline-none focus:ring-2 focus:ring-ring/30"
                />
                {STATUSES.filter((status) => status !== task.status).map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={busy === task.id}
                    onClick={() => change(task, status)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#B35D2D]/40 bg-[#FFF8F0] px-2 py-0.5 text-[10px] font-semibold text-[#4A2410] hover:border-[#B35D2D] disabled:opacity-50"
                  >
                    {busy === task.id ? <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" /> : null}
                    {TASK_STATUS_LABEL[status]}
                  </button>
                ))}
              </div>
            ) : null}
          </InsetListItem>
        ))}
      </InsetList>
    </div>
  );
}
