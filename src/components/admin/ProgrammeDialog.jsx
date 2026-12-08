import { useState } from "react";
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
import { FormField, inputClass } from "@/components/common/FormField";
import { DISTRICTS } from "@/lib/avenues";

export function ProgrammeDialog({ onSaved }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    district: DISTRICTS[0],
    school: "",
    cohort: "",
    students_target: 60,
    students_enrolled: 0,
    status: "planned",
    lead: "",
  });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await base44.entities.Programme.create({
        ...form,
        students_target: Number(form.students_target) || 0,
        students_enrolled: Number(form.students_enrolled) || 0,
      });
      toast.success("Programme created");
      setOpen(false);
      setForm({ ...form, name: "", school: "", cohort: "", lead: "" });
      onSaved?.();
    } catch (err) {
      toast.error(err.message || "Could not create the programme");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-10 rounded-xl border-border px-4 text-[13px] font-semibold">
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          New programme
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">Create a programme</DialogTitle>
          <DialogDescription className="text-[12.5px]">
            Coverage feeds the M&E and client dashboards automatically.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <FormField label="Programme name" htmlFor="programme-name">
            <input id="programme-name" className={inputClass} value={form.name} onChange={set("name")} placeholder="e.g. Pathways 2026 — Ri Bhoi" required />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="District" htmlFor="programme-district">
              <select id="programme-district" className={inputClass} value={form.district} onChange={set("district")}>
                {DISTRICTS.map((district) => (
                  <option key={district} value={district}>{district}</option>
                ))}
              </select>
            </FormField>
            <FormField label="School" htmlFor="programme-school">
              <input id="programme-school" className={inputClass} value={form.school} onChange={set("school")} />
            </FormField>
            <FormField label="Cohort" htmlFor="programme-cohort">
              <input id="programme-cohort" className={inputClass} value={form.cohort} onChange={set("cohort")} placeholder="e.g. Class XI · 2026" />
            </FormField>
            <FormField label="Lead" htmlFor="programme-lead">
              <input id="programme-lead" className={inputClass} value={form.lead} onChange={set("lead")} placeholder="Programme lead" />
            </FormField>
            <FormField label="Target students" htmlFor="programme-target">
              <input id="programme-target" type="number" min="0" className={inputClass} value={form.students_target} onChange={set("students_target")} />
            </FormField>
            <FormField label="Enrolled" htmlFor="programme-enrolled">
              <input id="programme-enrolled" type="number" min="0" className={inputClass} value={form.students_enrolled} onChange={set("students_enrolled")} />
            </FormField>
            <FormField label="Status" htmlFor="programme-status">
              <select id="programme-status" className={inputClass} value={form.status} onChange={set("status")}>
                <option value="planned">Planned</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </select>
            </FormField>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={busy} className="h-10 rounded-xl px-5 text-[13px] font-semibold">
              {busy ? "Creating…" : "Create programme"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}