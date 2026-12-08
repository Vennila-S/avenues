import { useState } from "react";
import { format } from "date-fns";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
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

const TYPES = [
  { value: "aptitude", label: "Aptitude" },
  { value: "interest", label: "Interest" },
  { value: "personality", label: "Personality" },
  { value: "learning", label: "Learning style" },
];

export function AssessmentDialog({ student, onSaved, triggerLabel = "Add assessment" }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    type: "aptitude",
    score: "",
    band: "proficient",
    taken_date: format(new Date(), "yyyy-MM-dd"),
    summary: "",
  });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await base44.entities.Assessment.create({
        student_id: student.id,
        student_name: student.full_name,
        student_email: student.email,
        type: form.type,
        score: Number(form.score) || 0,
        band: form.band,
        taken_date: form.taken_date,
        summary: form.summary,
      });
      toast.success("Assessment recorded");
      setOpen(false);
      setForm({ ...form, score: "", summary: "" });
      onSaved?.();
    } catch (err) {
      toast.error(err.message || "Could not save the assessment");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-10 rounded-xl border-border px-4 text-[13px] font-semibold">
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">Record an assessment</DialogTitle>
          <DialogDescription className="text-[12.5px]">
            Results appear on {student.full_name}'s shared record immediately.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Type" htmlFor="assessment-type">
              <select id="assessment-type" className={inputClass} value={form.type} onChange={set("type")}>
                {TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Score (0–100)" htmlFor="assessment-score">
              <input id="assessment-score" type="number" min="0" max="100" className={inputClass} value={form.score} onChange={set("score")} required />
            </FormField>
            <FormField label="Band" htmlFor="assessment-band">
              <select id="assessment-band" className={inputClass} value={form.band} onChange={set("band")}>
                <option value="emerging">Emerging</option>
                <option value="proficient">Proficient</option>
                <option value="advanced">Advanced</option>
              </select>
            </FormField>
            <FormField label="Date taken" htmlFor="assessment-date">
              <input id="assessment-date" type="date" className={inputClass} value={form.taken_date} onChange={set("taken_date")} required />
            </FormField>
          </div>
          <FormField label="Summary" htmlFor="assessment-summary" hint="What the result suggests for this student.">
            <textarea id="assessment-summary" className={textareaClass} value={form.summary} onChange={set("summary")} />
          </FormField>
          <DialogFooter>
            <Button type="submit" disabled={busy} className="h-10 rounded-xl px-5 text-[13px] font-semibold">
              {busy ? "Saving…" : "Save assessment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}