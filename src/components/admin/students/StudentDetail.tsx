import { COHORT_LABEL, GENDER_LABEL, CATEGORY_LABEL, QUALITY, REGISTRATION_LABEL } from "@/lib/admin-model";
import { formatDate, formatDateTime } from "@/lib/format";

function Row({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/50 py-1.5 last:border-0">
      <dt className="text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">{label}</dt>
      <dd className="max-w-[62%] text-right text-[11.5px] font-medium">{value || "—"}</dd>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section>
      <h3 className="mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{title}</h3>
      <div className="rounded-lg border border-border/80 px-3 py-1">{children}</div>
    </section>
  );
}

export function StudentDetail({ student, corrections }) {
  const quality = QUALITY[student.quality.status] || { label: student.quality.status };

  return (
    <div className="space-y-4">
      <Section title="Student information">
        <Row label="Unique student reference" value={student.student_ref || student.ref} />
        <Row label="Student name" value={student.full_name || student.name} />
        <Row label="Institution" value={student.institution} />
        <Row label="District" value={student.district} />
        <Row label="Block" value={student.block} />
        <Row
          label="Institution category"
          value={CATEGORY_LABEL[student.institution_category || student.category]}
        />
        <Row label="Class / year" value={student.grade} />
        <Row label="Cohort" value={COHORT_LABEL[student.cohort]} />
        <Row label="Gender" value={GENDER_LABEL[student.gender]} />
        <Row
          label="Date of birth"
          value={
            student.date_of_birth || student.dob
              ? formatDate(student.date_of_birth || student.dob, "d MMM yyyy")
              : ""
          }
        />
        <Row label="Phone" value={student.phone} />
        <Row label="Age group" value={student.age_group} />
      </Section>

      <Section title="Registration & verification">
        <Row
          label="Registration date"
          value={
            student.registered_on || student.registration_date
              ? formatDate(student.registered_on || student.registration_date, "d MMM yyyy")
              : ""
          }
        />
        <Row label="Registration source" value="Student submission · district registration drive" />
        <Row label="Registration status" value={REGISTRATION_LABEL[student.registration_status] || String(student.registration_status).replace(/_/g, " ")} />
        <Row label="Verification status" value={student.verification_label} />
        <Row label="Registration Base" value="Included (all submitted registrations)" />
        <Row
          label="Programme Base"
          value={
            student.registration_status === "verified" || student.programme_base
              ? `Included · verified${student.verified_on ? ` on ${formatDate(student.verified_on, "d MMM yyyy")}` : ""}`
              : "Not included — only M&E verification adds a student here"
          }
        />
        <Row label="Last updated" value={student.last_updated ? formatDateTime(student.last_updated) : ""} />
      </Section>

      <Section title="Assessment information">
        <Row label="Assessment assigned" value={student.assessment_status === "not_assigned" ? "Not assigned" : "Assigned"} />
        <Row label="Assessment completed" value={["completed", "reviewed"].includes(student.assessment_status) ? student.assessment_completed_on ? formatDate(student.assessment_completed_on, "d MMM yyyy") : "Completed" : "Not completed"} />
        <Row label="Report generated" value={student.report_available ? "Available to the student" : "Not generated"} />
        <Row label="Assessment review status" value={String(student.assessment_status).replace(/_/g, " ")} />
        <Row label="Career profile" value={student.profile || student.interest_cluster || "Not recorded"} />
      </Section>

      <Section title="Counselling information">
        <Row label="Assigned counsellor reference" value={student.counsellor_email || student.counsellor_ref || "Not assigned"} />
        <Row label="Counselling status" value={String(student.counselling_status).replace(/_/g, " ")} />
        <Row label="Group participation" value={String(student.group_status).replace(/_/g, " ")} />
        <Row label="Guidance / individual status" value={String(student.guidance_status).replace(/_/g, " ")} />
        <Row label="Pathway plan status" value={String(student.pathway_status).replace(/_/g, " ")} />
        <Row label="Follow-up status" value={String(student.follow_up_status).replace(/_/g, " ")} />
        <p className="border-t border-border/60 py-1.5 text-[10px] leading-snug text-muted-foreground">
          Confidential counselling notes and safeguarding records are not available in this workspace.
        </p>
      </Section>

      <Section title="Data quality information">
        <Row label="Current data quality status" value={quality.label} />
        <Row label="Missing fields" value={(student.quality.missing || []).join(", ")} />
        <Row label="Incorrect entries" value={(student.quality.issues || []).map((issue) => issue.label).join("; ")} />
        <Row
          label="Duplicate warnings"
          value={(student.quality.issues || [])
            .filter((issue) => String(issue.code || "").startsWith("duplicate"))
            .map((issue) => issue.label)
            .join("; ")}
        />
        <Row label="Previous corrections" value={corrections.length ? `${corrections.length} recorded change${corrections.length === 1 ? "" : "s"}` : "None"} />
        <Row label="Pending review requirement" value={student.quality.reverification ? "Flagged for M&E re-review" : "None"} />
        <p className="border-t border-border/60 py-1.5 text-[10px] leading-snug text-muted-foreground">
          Admin corrects inaccurate entries and spelling errors. M&E verifies records and decides Programme Base inclusion.
        </p>
      </Section>
    </div>
  );
}