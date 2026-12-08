import { useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { FormField, inputClass, textareaClass } from "@/components/common/FormField";
import { DISTRICTS, GRADES, STREAMS } from "@/lib/avenues";

// First-run setup for a student account that has no record yet.
export function StudentProfileForm({ user, onCreated }) {
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    school: "",
    district: DISTRICTS[0],
    grade: "Class XII",
    stream: "Undecided",
    phone: "",
    goals: "",
  });
  const [busy, setBusy] = useState(false);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await base44.entities.Student.create({
        ...form,
        email: user?.email,
        status: "active",
      });
      toast.success("Your student record is ready");
      onCreated?.();
    } catch (err) {
      toast.error(err.message || "Could not save your profile");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-border bg-card p-6 sm:p-8">
      <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-primary">One shared record</p>
      <h2 className="mt-2 font-heading text-xl font-semibold tracking-tight">
        Set up your student profile
      </h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
        Your counsellor uses this record for assessments, sessions and pathway planning. It takes a
        minute and follows you across every programme.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <FormField label="Full name" htmlFor="full_name">
          <input id="full_name" className={inputClass} value={form.full_name} onChange={set("full_name")} required />
        </FormField>
        <FormField label="Phone" htmlFor="phone">
          <input id="phone" className={inputClass} value={form.phone} onChange={set("phone")} placeholder="Optional" />
        </FormField>
        <FormField label="School or college" htmlFor="school">
          <input id="school" className={inputClass} value={form.school} onChange={set("school")} placeholder="e.g. St. Edmund's School" />
        </FormField>
        <FormField label="District" htmlFor="district">
          <select id="district" className={inputClass} value={form.district} onChange={set("district")}>
            {DISTRICTS.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Class or year" htmlFor="grade">
          <select id="grade" className={inputClass} value={form.grade} onChange={set("grade")}>
            {GRADES.map((grade) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Stream" htmlFor="stream">
          <select id="stream" className={inputClass} value={form.stream} onChange={set("stream")}>
            {STREAMS.map((stream) => (
              <option key={stream} value={stream}>
                {stream}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="What are you working towards?" htmlFor="goals" className="sm:col-span-2">
          <textarea id="goals" className={textareaClass} value={form.goals} onChange={set("goals")} placeholder="e.g. Nursing in Shillong, or a diploma in hospitality" />
        </FormField>
      </div>

      <Button type="submit" disabled={busy} className="mt-6 h-11 rounded-xl px-6 text-sm font-semibold">
        {busy ? "Saving…" : "Create my record"}
      </Button>
    </form>
  );
}