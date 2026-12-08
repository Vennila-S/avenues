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
import { FormField, inputClass, textareaClass } from "@/components/common/FormField";

export function PathwayDialog({ onSaved }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: "",
    stream: "Science",
    summary: "",
    subjects: "",
    entrance_exams: "",
    demand: "medium",
    outlook: "",
  });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await base44.entities.Pathway.create(form);
      toast.success("Pathway added to the catalogue");
      setOpen(false);
      setForm({ ...form, title: "", summary: "", subjects: "", entrance_exams: "", outlook: "" });
      onSaved?.();
    } catch (err) {
      toast.error(err.message || "Could not add the pathway");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-10 rounded-xl border-border px-4 text-[13px] font-semibold">
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Add pathway
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">Add a career pathway</DialogTitle>
          <DialogDescription className="text-[12.5px]">
            Pathways appear on every student's dashboard, matched to their stream.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <FormField label="Title" htmlFor="pathway-title">
            <input id="pathway-title" className={inputClass} value={form.title} onChange={set("title")} placeholder="e.g. Nursing & allied health" required />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Stream" htmlFor="pathway-stream">
              <select id="pathway-stream" className={inputClass} value={form.stream} onChange={set("stream")}>
                {["Science", "Commerce", "Arts", "Vocational"].map((stream) => (
                  <option key={stream} value={stream}>{stream}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Demand" htmlFor="pathway-demand">
              <select id="pathway-demand" className={inputClass} value={form.demand} onChange={set("demand")}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </FormField>
          </div>
          <FormField label="Summary" htmlFor="pathway-summary">
            <textarea id="pathway-summary" className={textareaClass} value={form.summary} onChange={set("summary")} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Subjects to keep open" htmlFor="pathway-subjects">
              <input id="pathway-subjects" className={inputClass} value={form.subjects} onChange={set("subjects")} placeholder="Biology, Chemistry" />
            </FormField>
            <FormField label="Entrance exams" htmlFor="pathway-exams">
              <input id="pathway-exams" className={inputClass} value={form.entrance_exams} onChange={set("entrance_exams")} placeholder="NEET, state nursing entrance" />
            </FormField>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={busy} className="h-10 rounded-xl px-5 text-[13px] font-semibold">
              {busy ? "Saving…" : "Add pathway"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}