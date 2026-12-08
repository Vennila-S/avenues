import { useState } from "react";
import { UserPlus } from "lucide-react";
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
import { DISTRICTS, GRADES, STREAMS } from "@/lib/avenues";

export function StudentDialog({ onSaved }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    school: "",
    district: DISTRICTS[0],
    grade: "Class XII",
    stream: "Undecided",
    counsellor_email: "",
    status: "active",
  });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await base44.entities.Student.create(form);
      toast.success("Student added to the shared record");
      setOpen(false);
      setForm({ ...form, full_name: "", email: "", school: "", counsellor_email: "" });
      onSaved?.();
    } catch (err) {
      toast.error(err.message || "Could not add the student");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="h-10 rounded-xl px-4 text-[13px] font-semibold">
          <UserPlus className="mr-1.5 h-3.5 w-3.5" />
          Add student
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">Add a student</DialogTitle>
          <DialogDescription className="text-[12.5px]">
            The email links this record to the student's own sign-in.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full name" htmlFor="student-name">
              <input id="student-name" className={inputClass} value={form.full_name} onChange={set("full_name")} required />
            </FormField>
            <FormField label="Email" htmlFor="student-email">
              <input id="student-email" type="email" className={inputClass} value={form.email} onChange={set("email")} />
            </FormField>
            <FormField label="School" htmlFor="student-school">
              <input id="student-school" className={inputClass} value={form.school} onChange={set("school")} />
            </FormField>
            <FormField label="District" htmlFor="student-district">
              <select id="student-district" className={inputClass} value={form.district} onChange={set("district")}>
                {DISTRICTS.map((district) => (
                  <option key={district} value={district}>{district}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Class or year" htmlFor="student-grade">
              <select id="student-grade" className={inputClass} value={form.grade} onChange={set("grade")}>
                {GRADES.map((grade) => (
                  <option key={grade} value={grade}>{grade}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Stream" htmlFor="student-stream">
              <select id="student-stream" className={inputClass} value={form.stream} onChange={set("stream")}>
                {STREAMS.map((stream) => (
                  <option key={stream} value={stream}>{stream}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Counsellor email" htmlFor="student-counsellor">
              <input id="student-counsellor" type="email" className={inputClass} value={form.counsellor_email} onChange={set("counsellor_email")} placeholder="coach@avenues.com" />
            </FormField>
            <FormField label="Status" htmlFor="student-status">
              <select id="student-status" className={inputClass} value={form.status} onChange={set("status")}>
                <option value="active">Active</option>
                <option value="on_hold">On hold</option>
                <option value="graduated">Graduated</option>
              </select>
            </FormField>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={busy} className="h-10 rounded-xl px-5 text-[13px] font-semibold">
              {busy ? "Saving…" : "Add student"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}