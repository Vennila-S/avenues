import { useEffect, useState } from "react";
import { Pencil, Save, X } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Panel, Btn, Field, inputCls, textareaCls } from "@/components/counsellor/ui";

const FIELDS = [
  { key: "stated_interests", label: "Stated interests", placeholder: "What the student says they enjoy" },
  { key: "career_aspirations", label: "Career aspirations", placeholder: "What they hope to do next" },
  { key: "preferred_subjects", label: "Preferred subjects", placeholder: "Subjects they want to keep studying" },
  { key: "academic_context", label: "Academic context", placeholder: "Marks, subjects, attendance, learning context" },
  { key: "personal_considerations", label: "Personal career considerations", placeholder: "Family, travel, work, financial context they raised" },
  { key: "student_questions", label: "Student's own questions", placeholder: "Questions the student brought to counselling" },
  { key: "guidance_expectations", label: "Guidance expectations", placeholder: "What support they expect from the programme" },
];

function pick(student) {
  return Object.fromEntries(FIELDS.map((field) => [field.key, student[field.key] || ""]));
}

export function ReflectionCard({ student, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => pick(student));

  useEffect(() => {
    setForm(pick(student));
  }, [student]);

  async function save() {
    setSaving(true);
    try {
      await base44.entities.Student.update(student.id, form);
      toast.success("Student reflection updated");
      setEditing(false);
      onSaved?.();
    } catch (error) {
      toast.error(error?.message || "The reflection could not be saved");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel
      eyebrow="Student voice"
      title="Reflection & context"
      description="Recorded in the student's own terms and reviewed alongside the assessment."
      action={
        editing ? (
          <div className="flex gap-1.5">
            <Btn variant="outline" onClick={() => setEditing(false)}>
              <X className="h-3 w-3" aria-hidden="true" /> Cancel
            </Btn>
            <Btn onClick={save} disabled={saving}>
              <Save className="h-3 w-3" aria-hidden="true" /> {saving ? "Saving…" : "Save"}
            </Btn>
          </div>
        ) : (
          <Btn variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="h-3 w-3" aria-hidden="true" /> Update
          </Btn>
        )
      }
    >
      {editing ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <Field key={field.key} label={field.label} className={field.key === "academic_context" ? "sm:col-span-2" : ""}>
              <textarea
                value={form[field.key]}
                onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                placeholder={field.placeholder}
                className={textareaCls}
              />
            </Field>
          ))}
          <p className="text-[10.5px] leading-snug text-muted-foreground sm:col-span-2">
            Record what the student shared. Do not record assumptions about their background or family.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <div key={field.key} className={field.key === "academic_context" ? "sm:col-span-2" : ""}>
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {field.label}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed">
                {student[field.key] || <span className="text-muted-foreground">Not recorded yet</span>}
              </p>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}