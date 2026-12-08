import { useState } from "react";
import { addDays, format } from "date-fns";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FormField, inputClass, textareaClass } from "@/components/common/FormField";
import { SESSION_MODES } from "@/lib/avenues";

const defaultSlot = () => format(addDays(new Date(), 1), "yyyy-MM-dd") + "T10:00";

export function SessionDialog({ students = [], fixedStudent, onSaved, triggerLabel = "New session" }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    student_id: fixedStudent?.id || "",
    scheduled_for: defaultSlot(),
    mode: "in_person",
    focus: "",
    notes: "",
  });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    const student = fixedStudent || students.find((item) => item.id === form.student_id);
    if (!student) {
      toast.error("Choose a student first");
      return;
    }
    setBusy(true);
    try {
      await base44.entities.Session.create({
        student_id: student.id,
        student_name: student.full_name,
        student_email: student.email,
        counsellor_email: user?.email,
        counsellor_name: user?.full_name || user?.email,
        scheduled_for: new Date(form.scheduled_for).toISOString(),
        mode: form.mode,
        status: "scheduled",
        focus: form.focus,
        notes: form.notes,
      });
      toast.success("Session booked");
      setOpen(false);
      setForm({ ...form, focus: "", notes: "", scheduled_for: defaultSlot() });
      onSaved?.();
    } catch (err) {
      toast.error(err.message || "Could not book the session");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="h-10 rounded-xl px-4 text-[13px] font-semibold">
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">Book a counselling session</DialogTitle>
          <DialogDescription className="text-[12.5px]">
            The student sees it on their record straight away.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {!fixedStudent && (
            <FormField label="Student" htmlFor="session-student">
              <select id="session-student" className={inputClass} value={form.student_id} onChange={set("student_id")} required>
                <option value="">Choose a student…</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.full_name} · {student.school || student.district || "—"}
                  </option>
                ))}
              </select>
            </FormField>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Date & time" htmlFor="session-when">
              <input id="session-when" type="datetime-local" className={inputClass} value={form.scheduled_for} onChange={set("scheduled_for")} required />
            </FormField>
            <FormField label="Mode" htmlFor="session-mode">
              <select id="session-mode" className={inputClass} value={form.mode} onChange={set("mode")}>
                {SESSION_MODES.map((mode) => (
                  <option key={mode.value} value={mode.value}>
                    {mode.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField label="Focus" htmlFor="session-focus">
            <input id="session-focus" className={inputClass} value={form.focus} onChange={set("focus")} placeholder="e.g. Reviewing science stream options" />
          </FormField>
          <FormField label="Private notes" htmlFor="session-notes" hint="Only visible to you and the M&E team.">
            <textarea id="session-notes" className={textareaClass} value={form.notes} onChange={set("notes")} />
          </FormField>
          <DialogFooter>
            <Button type="submit" disabled={busy} className="h-10 rounded-xl px-5 text-[13px] font-semibold">
              {busy ? "Booking…" : "Book session"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}