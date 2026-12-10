"use client";

import { useMemo, useState } from "react";
import { KeyRound, Pencil, ShieldCheck, ShieldOff, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { DISTRICTS, GRADES, STREAMS } from "@/lib/avenues";
import { SCHOOLS, syncAdminStudentsFromStudents } from "@/lib/mockData";
import { registerStudentRecord } from "@/lib/demoStoreOps";
import { WORKSPACES } from "@/lib/workspaces";

type RoleDraft = {
  full_name: string;
  email: string;
  workspace: string;
  scope: string;
  phone: string;
  city: string;
  state: string;
  pincode: string;
  preferred_language: string;
  // Student
  student_category: string;
  date_of_birth: string;
  gender: string;
  school: string;
  school_board: string;
  district: string;
  block: string;
  institution_category: string;
  grade: string;
  stream: string;
  college_major: string;
  college_year: string;
  guardian_name: string;
  guardian_phone: string;
  goals: string;
  // M&E
  employee_id: string;
  assigned_blocks: string;
  verification_level: string;
  academic_year: string;
  supervisor_name: string;
  // Counsellor
  qualification: string;
  career_cell: string;
  languages: string;
  cohorts_handled: string;
  max_caseload: string;
  years_experience: string;
  training_plan: string;
  certification_status: string;
  certifying_org: string;
  // Admin
  designation: string;
  employee_code: string;
  school_id_ref: string;
  admin_scope_tier: string;
  assigned_institutions: string;
  permission_preset: string;
  // Client
  organisation: string;
  partner_code: string;
  programme_code: string;
  client_access_tier: string;
  reporting_frequency: string;
  // Super Admin
  department: string;
  authority_level: string;
  audit_retention: string;
  mfa_enforced: boolean;
};

function makeEmptyDraft(schools: any[], districts: string[], classes: string[], role = "me"): RoleDraft {
  return {
    full_name: "",
    email: "",
    workspace: role,
    scope: districts[0] || "East Khasi Hills",
    phone: "",
    city: "Shillong",
    state: "Meghalaya",
    pincode: "793001",
    preferred_language: "English",
    student_category: "Class 11–12",
    date_of_birth: "2008-08-15",
    gender: "female",
    school: schools[0]?.name || SCHOOLS[0].name,
    school_board: "State Board (MBOSE)",
    district: districts[0] || DISTRICTS[0],
    block: schools[0]?.block || SCHOOLS[0].block,
    institution_category: schools[0]?.category || "government",
    grade: classes[2] || classes[0] || "Class XI",
    stream: "Science",
    college_major: "",
    college_year: "1st Year",
    guardian_name: "",
    guardian_phone: "",
    goals: "",
    employee_id: "ME-EKH-004",
    assigned_blocks: "Shillong Urban, Mylliem",
    verification_level: "Verify, Upload ID Docs & Approve Retakes",
    academic_year: "2026–27",
    supervisor_name: "District M&E Lead",
    qualification: "M.Sc. Counselling Psychology",
    career_cell: "District Career Cell, Shillong",
    languages: "English, Khasi",
    cohorts_handled: "All cohorts (IX–XII & College)",
    max_caseload: "40",
    years_experience: "5",
    training_plan: "Expert",
    certification_status: "Certified",
    certifying_org: "ChooseMyCareer Academy",
    designation: role === "client" ? "District Education Officer" : role === "super_admin" ? "Platform Governance Lead" : "District Programme Coordinator",
    employee_code: "ADM-EKH-01",
    school_id_ref: "ALL-EKH",
    admin_scope_tier: "District-wide (Assigned Scope)",
    assigned_institutions: "All institutions in assigned district",
    permission_preset: "Data Operations & CSV Uploads",
    organisation: "Directorate of School Education & Literacy",
    partner_code: "PTR-EKH-01",
    programme_code: "EKH-IYEP",
    client_access_tier: "Read-only Aggregates & Filtered Impact Annexures",
    reporting_frequency: "Monthly",
    department: "Platform Governance & Audit",
    authority_level: "Unrestricted Multi-District, RBAC & Audit",
    audit_retention: "Immutable 5-Year Governance Log",
    mfa_enforced: true,
  };
}

function DropdownOrTextField({
  label,
  value,
  onChange,
  options,
  placeholder = "Type or choose preset…",
  required = false,
  multiAppend = false,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: string[];
  placeholder?: string;
  required?: boolean;
  multiAppend?: boolean;
}) {
  const matched = options.includes(value);
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      <div className="grid gap-1.5 sm:grid-cols-2">
        <select
          aria-label={`${label} preset`}
          className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
          value={multiAppend ? "" : matched ? value : "__custom__"}
          onChange={(e) => {
            const picked = e.target.value;
            if (!picked || picked === "__custom__") return;
            if (multiAppend) {
              const parts = value.split(",").map((p) => p.trim()).filter(Boolean);
              if (!parts.includes(picked)) onChange([...parts, picked].join(", "));
            } else {
              onChange(picked);
            }
          }}
        >
          <option value={multiAppend ? "" : "__custom__"}>
            {multiAppend ? "+ Add from list…" : "Select preset or type →"}
          </option>
          {options.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
        <Input
          required={required}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}

function RoleSpecificFormFields({
  draft,
  setDraft,
  schools,
  districts,
  blocks,
  classes,
  academicYears,
  isCreate = false,
}: {
  draft: RoleDraft;
  setDraft: (next: RoleDraft) => void;
  schools: any[];
  districts: string[];
  blocks: string[];
  classes: string[];
  academicYears: string[];
  isCreate?: boolean;
}) {
  const role = draft.workspace;
  const set = (patch: Partial<RoleDraft>) => setDraft({ ...draft, ...patch });

  return (
    <div className="space-y-3.5 text-xs">
      {/* Common identity header */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>{role === "client" ? "Representative Full Name *" : "Full Name *"}</Label>
          <Input
            required
            placeholder={role === "student" ? "e.g. Banri Khongwir" : role === "counsellor" ? "e.g. Dr. Rida Mawlong" : "Full name"}
            value={draft.full_name}
            onChange={(e) => set({ full_name: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Official / Login Email *</Label>
          <Input
            type="email"
            required
            placeholder={`${role}.user@avenues.local`}
            value={draft.email}
            onChange={(e) => set({ email: e.target.value })}
          />
        </div>
      </div>

      {/* STUDENT REGISTRATION FORM */}
      {role === "student" && (
        <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-3.5">
          <p className="font-semibold text-primary">
            Student Academic &amp; Registration Base Details
          </p>
          <p className="text-[11px] text-muted-foreground">
            {isCreate
              ? "Enters Registration Base (Pending M&E Verification). Student cannot upload ID docs — M&E handles ID verification and issues the assessment test code."
              : "Student profile scope and academic enrollment details."}
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Mobile (10 digits)</Label>
              <Input placeholder="9863012345" value={draft.phone} onChange={(e) => set({ phone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Date of Birth *</Label>
              <Input type="date" required value={draft.date_of_birth} onChange={(e) => set({ date_of_birth: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Gender *</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.gender} onChange={(e) => set({ gender: e.target.value })}>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <Label>Institution / School * <span className="font-normal text-muted-foreground">(Master Data dropdown or custom school)</span></Label>
              <div className="grid gap-1.5 sm:grid-cols-2">
                <select
                  aria-label="Institution dropdown"
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                  value={schools.some((s: any) => s.name === draft.school) ? draft.school : "__custom__"}
                  onChange={(e) => {
                    const schoolName = e.target.value;
                    if (schoolName === "__custom__") {
                      set({ school: "" });
                      return;
                    }
                    const matched = schools.find((s: any) => s.name === schoolName);
                    set({
                      school: schoolName,
                      district: matched?.district || draft.district,
                      block: matched?.block || draft.block,
                      institution_category: matched?.category || draft.institution_category,
                      scope: `${matched?.district || draft.district} · ${schoolName}`,
                    });
                  }}
                >
                  {schools.map((s: any) => (
                    <option key={s.name} value={s.name}>{s.name}</option>
                  ))}
                  <option value="__custom__">Other / Custom institution…</option>
                </select>
                <Input
                  required
                  placeholder="Enter institution if not in dropdown"
                  value={draft.school}
                  onChange={(e) => set({ school: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>District *</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.district} onChange={(e) => set({ district: e.target.value })}>
                {districts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <DropdownOrTextField
              label="Block (Dropdown + Custom text)"
              value={draft.block}
              onChange={(val) => set({ block: val })}
              options={blocks}
              placeholder="Select or type block"
            />
            <div className="space-y-1">
              <Label>Class / Year *</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.grade} onChange={(e) => set({ grade: e.target.value })}>
                {classes.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Student Category *</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.student_category} onChange={(e) => set({ student_category: e.target.value })}>
                <option value="Class 5–7">Class 5–7</option>
                <option value="Class 8–10">Class 8–10</option>
                <option value="Class 11–12">Class 11–12</option>
                <option value="College Student">College Student</option>
                <option value="Working Professional">Working Professional</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>School / Education Board *</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.school_board} onChange={(e) => set({ school_board: e.target.value })}>
                <option value="State Board (MBOSE)">State Board (MBOSE)</option>
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="University / Technical">University / Technical</option>
                <option value="International Boards">International Boards</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Preferred Guidance Language</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.preferred_language} onChange={(e) => set({ preferred_language: e.target.value })}>
                {["English", "Khasi", "Garo", "Hindi", "Jaintia", "Bengali", "Assamese"].map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Academic Stream</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.stream} onChange={(e) => set({ stream: e.target.value })}>
                {STREAMS.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label>City / Town</Label>
              <Input placeholder="e.g. Shillong" value={draft.city} onChange={(e) => set({ city: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>PIN Code</Label>
              <Input placeholder="793001" value={draft.pincode} onChange={(e) => set({ pincode: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Parent / Guardian Name</Label>
              <Input placeholder="Guardian full name" value={draft.guardian_name} onChange={(e) => set({ guardian_name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Parent / Guardian Phone</Label>
              <Input placeholder="10-digit mobile" value={draft.guardian_phone} onChange={(e) => set({ guardian_phone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Career Interests / Goals</Label>
              <Input placeholder="Optional initial career goals" value={draft.goals} onChange={(e) => set({ goals: e.target.value })} />
            </div>
            {draft.student_category === "College Student" && (
              <>
                <div className="space-y-1 sm:col-span-2">
                  <Label>Degree / Major Subject</Label>
                  <Input placeholder="e.g. B.Sc. Biotechnology, B.Com" value={draft.college_major} onChange={(e) => set({ college_major: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label>College Year</Label>
                  <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.college_year} onChange={(e) => set({ college_year: e.target.value })}>
                    {["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year"].map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* M&E COORDINATOR FORM */}
      {role === "me" && (
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
          <p className="font-semibold text-amber-950">M&amp;E Officer &amp; Verification Authority Details</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Officer / Employee ID *</Label>
              <Input required placeholder="ME-EKH-004" value={draft.employee_id} onChange={(e) => set({ employee_id: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Mobile Number</Label>
              <Input placeholder="10-digit mobile" value={draft.phone} onChange={(e) => set({ phone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Assigned District *</Label>
              <select
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                value={draft.district}
                onChange={(e) => set({ district: e.target.value, scope: `${e.target.value} · Verification` })}
              >
                {districts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <DropdownOrTextField
                label="Assigned Block(s) (Multi-pick dropdown + text)"
                value={draft.assigned_blocks}
                onChange={(val) => set({ assigned_blocks: val })}
                options={blocks}
                placeholder="e.g. Shillong Urban, Mylliem"
                multiAppend
              />
            </div>
            <div className="space-y-1">
              <Label>Verification Clearance *</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.verification_level} onChange={(e) => set({ verification_level: e.target.value })}>
                <option value="Verify, Upload ID Docs & Approve Retakes">Verify, Upload ID Docs &amp; Approve Retakes</option>
                <option value="Upload ID Docs & Return Corrections Only">Upload ID Docs &amp; Return Corrections Only</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Programme Academic Cycle *</Label>
              <select
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                value={draft.academic_year}
                onChange={(e) => set({ academic_year: e.target.value })}
              >
                {academicYears.map((yr) => <option key={yr} value={yr}>{yr}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label>City / Town</Label>
              <Input placeholder="e.g. Shillong" value={draft.city} onChange={(e) => set({ city: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Reporting Officer / Supervisor</Label>
              <Input placeholder="e.g. District M&E Lead" value={draft.supervisor_name} onChange={(e) => set({ supervisor_name: e.target.value })} />
            </div>
          </div>
        </div>
      )}

      {/* COUNSELLOR FORM */}
      {role === "counsellor" && (
        <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
          <p className="font-semibold text-emerald-950">Career Counsellor Credentials &amp; Caseload Scope</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <DropdownOrTextField
                label="Qualification / Accreditation * (Dropdown + Text)"
                required
                value={draft.qualification}
                onChange={(val) => set({ qualification: val })}
                options={[
                  "M.Sc. Counselling Psychology",
                  "M.A. Applied Psychology",
                  "PG Diploma in Career Guidance & Counselling",
                  "Ph.D. Counselling & Career Education",
                ]}
                placeholder="Select or specify qualification"
              />
            </div>
            <div className="space-y-1">
              <Label>Mobile Number</Label>
              <Input placeholder="10-digit contact" value={draft.phone} onChange={(e) => set({ phone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Primary District *</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.district} onChange={(e) => set({ district: e.target.value })}>
                {districts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <DropdownOrTextField
                label="Career Cell / Hub Location * (Dropdown + Text)"
                required
                value={draft.career_cell}
                onChange={(val) => set({ career_cell: val, scope: val })}
                options={[
                  "District Career Cell, Shillong",
                  "Mawphlang & Pynursla Career Hub",
                  ...schools.map((s: any) => `${s.name} Career Cell`),
                ]}
                placeholder="Select career hub or enter custom cell"
              />
            </div>
            <div className="sm:col-span-2">
              <DropdownOrTextField
                label="Counselling Languages * (Multi-pick dropdown + text)"
                required
                value={draft.languages}
                onChange={(val) => set({ languages: val })}
                options={["English", "Khasi", "Garo", "Hindi", "Jaintia", "Bengali", "Assamese"]}
                placeholder="e.g. English, Khasi, Garo, Hindi"
                multiAppend
              />
            </div>
            <div className="space-y-1">
              <Label>Target Student Cohorts &amp; Max Caseload</Label>
              <div className="flex gap-2">
                <select className="h-9 flex-1 rounded-md border border-input bg-background px-2 text-xs" value={draft.cohorts_handled} onChange={(e) => set({ cohorts_handled: e.target.value })}>
                  <option value="All cohorts (IX–XII & College)">All cohorts (IX–XII &amp; College)</option>
                  <option value="Classes IX–X">Classes IX–X</option>
                  <option value="Classes XI–XII & College">Classes XI–XII &amp; College</option>
                </select>
                <Input type="number" className="w-20" value={draft.max_caseload} onChange={(e) => set({ max_caseload: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>City / Hub Town</Label>
              <Input placeholder="Shillong" value={draft.city} onChange={(e) => set({ city: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Years of Experience</Label>
              <Input type="number" placeholder="5" value={draft.years_experience} onChange={(e) => set({ years_experience: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Counsellor Training Track</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.training_plan} onChange={(e) => set({ training_plan: e.target.value })}>
                <option value="Foundation">Foundation</option>
                <option value="Expert">Expert</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Certification Status</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.certification_status} onChange={(e) => set({ certification_status: e.target.value })}>
                <option value="Certified">Certified</option>
                <option value="Completed">Completed</option>
                <option value="In Progress">In Progress</option>
                <option value="Not Started">Not Started</option>
              </select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Certifying Organisation</Label>
              <Input placeholder="e.g. ChooseMyCareer Academy" value={draft.certifying_org} onChange={(e) => set({ certifying_org: e.target.value })} />
            </div>
          </div>
        </div>
      )}

      {/* ADMIN FORM */}
      {role === "admin" && (
        <div className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/50 p-3.5">
          <p className="font-semibold text-sky-950">Admin Operational Role &amp; Scope Boundaries</p>
          <p className="text-[11px] text-muted-foreground">
            Admins manage student data quality &amp; CSV uploads within their assigned scope. Super Admin controls (accounts, RBAC, master data) stay restricted.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <DropdownOrTextField
                label="Admin Designation * (Dropdown + Text)"
                required
                value={draft.designation}
                onChange={(val) => set({ designation: val })}
                options={[
                  "District Programme Coordinator",
                  "Block Operations Administrator",
                  "Student Data Quality Officer",
                ]}
                placeholder="Select or enter admin designation"
              />
            </div>
            <div className="space-y-1">
              <Label>Mobile Number</Label>
              <Input placeholder="10-digit mobile" value={draft.phone} onChange={(e) => set({ phone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Assigned District *</Label>
              <select
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                value={draft.district}
                onChange={(e) => set({ district: e.target.value, scope: `${e.target.value} · Operational` })}
              >
                {districts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Scope Boundary Tier *</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.admin_scope_tier} onChange={(e) => set({ admin_scope_tier: e.target.value })}>
                <option value="District-wide (Assigned Scope)">District-wide (Assigned Scope)</option>
                <option value="Block-specific Operations">Block-specific Operations</option>
                <option value="Institution-specific Coordinator">Institution-specific Coordinator</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <DropdownOrTextField
                label="Assigned Institutions / Blocks (Multi-pick dropdown + text)"
                value={draft.assigned_institutions}
                onChange={(val) => set({ assigned_institutions: val })}
                options={["All institutions in assigned district", ...blocks, ...schools.map((s: any) => s.name)]}
                placeholder="e.g. Shillong Urban, Mylliem blocks"
                multiAppend
              />
            </div>
            <div className="space-y-1">
              <Label>Employee / Admin Code</Label>
              <Input placeholder="ADM-EKH-01" value={draft.employee_code} onChange={(e) => set({ employee_code: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>School / Hub Reference ID</Label>
              <Input placeholder="ALL-EKH or School Code" value={draft.school_id_ref} onChange={(e) => set({ school_id_ref: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>City / State</Label>
              <Input placeholder="Shillong, Meghalaya" value={`${draft.city}, ${draft.state}`} onChange={(e) => set({ city: e.target.value.split(",")[0]?.trim() || e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Operational Permission Preset</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.permission_preset} onChange={(e) => set({ permission_preset: e.target.value })}>
                <option value="Data Operations & CSV Uploads">Data Operations &amp; CSV Uploads</option>
                <option value="Student Corrections Only">Student Corrections Only</option>
                <option value="Read-Only Monitoring">Read-Only Monitoring</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* CLIENT FORM */}
      {role === "client" && (
        <div className="space-y-3 rounded-xl border border-border bg-secondary/40 p-3.5">
          <p className="font-semibold text-foreground">External Client / Monitoring Partner Details</p>
          <p className="text-[11px] text-muted-foreground">
            Read-only aggregate dashboards &amp; supporting Excel/CSV/PDF annexures. Confidential counselling notes and raw responses are never visible.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <DropdownOrTextField
                label="Organisation / Department Name * (Dropdown + Text)"
                required
                value={draft.organisation}
                onChange={(val) => set({ organisation: val })}
                options={[
                  "Directorate of School Education & Literacy",
                  "District Administration (DC Office)",
                  "Samagra Shiksha Abhiyan",
                  "CSR / Implementation Partner",
                ]}
                placeholder="Select department or enter partner name"
              />
            </div>
            <div className="sm:col-span-2">
              <DropdownOrTextField
                label="Representative Designation * (Dropdown + Text)"
                required
                value={draft.designation}
                onChange={(val) => set({ designation: val })}
                options={[
                  "District Education Officer",
                  "State Programme Director",
                  "District Monitoring Officer",
                  "Partner Programme Lead",
                ]}
                placeholder="Select or enter title"
              />
            </div>
            <div className="space-y-1">
              <Label>Assigned Programme *</Label>
              <select
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                value={draft.programme_code}
                onChange={(e) => set({ programme_code: e.target.value })}
              >
                <option value="EKH-IYEP">EKH-IYEP</option>
                <option value="MEGH-STATE">State-wide Pilot</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Authorised District Scope *</Label>
              <select
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                value={draft.district}
                onChange={(e) => set({ district: e.target.value, scope: `${e.target.value} · Read-only` })}
              >
                {districts.map((d) => <option key={d} value={d}>{d}</option>)}
                <option value="All Districts">All Districts</option>
              </select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Permitted Read-Only Monitoring Scope *</Label>
              <select
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                value={draft.client_access_tier}
                onChange={(e) => set({ client_access_tier: e.target.value })}
              >
                <option value="Read-only Aggregates & Filtered Impact Annexures">Read-only Aggregates &amp; Filtered Impact Annexures</option>
                <option value="Participation & Coverage Dashboards Only">Participation &amp; Coverage Dashboards Only</option>
                <option value="Executive Summary Reports Only">Executive Summary Reports Only</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Partner / Department Code</Label>
              <Input placeholder="PTR-EKH-01" value={draft.partner_code} onChange={(e) => set({ partner_code: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Official Contact Number</Label>
              <Input placeholder="10-digit mobile" value={draft.phone} onChange={(e) => set({ phone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>City / Headquarters</Label>
              <Input placeholder="Shillong" value={draft.city} onChange={(e) => set({ city: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Reporting Cadence</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.reporting_frequency} onChange={(e) => set({ reporting_frequency: e.target.value })}>
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Weekly">Weekly</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* SUPER ADMIN FORM */}
      {role === "super_admin" && (
        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-3.5">
          <p className="flex items-center gap-1.5 font-semibold text-primary">
            <ShieldCheck className="h-4 w-4" /> Super Admin Governance &amp; Platform Authority
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <DropdownOrTextField
                label="Governance Title * (Dropdown + Text)"
                required
                value={draft.designation}
                onChange={(val) => set({ designation: val })}
                options={[
                  "Platform Governance Lead",
                  "Chief Programme Administrator",
                  "System & RBAC Architect",
                ]}
                placeholder="Select or specify title"
              />
            </div>
            <div className="space-y-1">
              <Label>Mobile Contact</Label>
              <Input placeholder="10-digit emergency contact" value={draft.phone} onChange={(e) => set({ phone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Governance Department</Label>
              <Input placeholder="Platform Governance & Audit" value={draft.department} onChange={(e) => set({ department: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Governance Authority Scope *</Label>
              <select
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                value={draft.authority_level}
                onChange={(e) => set({ authority_level: e.target.value })}
              >
                <option value="Unrestricted Multi-District, RBAC & Audit">Unrestricted Multi-District, RBAC &amp; Audit</option>
                <option value="Multi-District Oversight & Approvals">Multi-District Oversight &amp; Approvals</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Audit Trail Policy</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={draft.audit_retention} onChange={(e) => set({ audit_retention: e.target.value })}>
                <option value="Immutable 5-Year Governance Log">Immutable 5-Year Governance Log</option>
                <option value="Indefinite Compliance Archive">Indefinite Compliance Archive</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 pt-1 text-[11px] font-medium">
            <input
              type="checkbox"
              checked={Boolean(draft.mfa_enforced)}
              onChange={(e) => set({ mfa_enforced: e.target.checked })}
            />
            Require multi-factor confirmation for RBAC &amp; sensitive approvals
          </label>
        </div>
      )}
    </div>
  );
}

export default function SuperAdminAccountsView() {
  const { sa, search: globalSearch, mutate } = useSuperAdmin();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");
  const [sortBy, setSortBy] = useState("full_name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const schools = useMemo(() => {
    const active = (sa.masterData?.institutions || []).filter((i: any) => i.active !== false);
    return active.length ? active : SCHOOLS;
  }, [sa.masterData?.institutions]);
  const districts = useMemo(() => {
    const active = (sa.masterData?.districts || []).filter((d: any) => d.active !== false).map((d: any) => d.name);
    return active.length ? active : DISTRICTS;
  }, [sa.masterData?.districts]);
  const blocks = useMemo(() => (sa.masterData?.blocks || []).map((b: any) => b.name), [sa.masterData?.blocks]);
  const classes = useMemo(() => ((sa.masterData?.classes || []).length ? sa.masterData.classes : GRADES), [sa.masterData?.classes]);
  const academicYears = useMemo(
    () => ((sa.masterData?.academicYears || []).length ? sa.masterData.academicYears.map((y: any) => y.label) : ["2025–26", "2026–27", "2027–28"]),
    [sa.masterData?.academicYears],
  );

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [draft, setDraft] = useState<RoleDraft>(() => makeEmptyDraft(schools, districts, classes, "student"));
  const [editDraft, setEditDraft] = useState<RoleDraft>(() => makeEmptyDraft(schools, districts, classes, "admin"));

  const accounts = sa.accounts || [];
  const scopes = useMemo(
    () => [...new Set(accounts.map((a: any) => a.scope).filter(Boolean))] as string[],
    [accounts],
  );
  const effectiveQuery = (query || globalSearch).trim().toLowerCase();

  const visible = useMemo(() => {
    return [...accounts]
      .filter((acc: any) => {
        const qOk = !effectiveQuery || `${acc.full_name} ${acc.email} ${acc.scope}`.toLowerCase().includes(effectiveQuery);
        const rOk = roleFilter === "all" || acc.workspace === roleFilter;
        const stOk = statusFilter === "all" || (statusFilter === "active" ? acc.active : !acc.active);
        const scOk = scopeFilter === "all" || acc.scope === scopeFilter;
        return qOk && rOk && stOk && scOk;
      })
      .sort((a: any, b: any) => {
        const factor = sortDir === "asc" ? 1 : -1;
        if (sortBy === "workspace") return String(a.workspace).localeCompare(String(b.workspace)) * factor;
        return String(a.full_name).localeCompare(String(b.full_name)) * factor;
      });
  }, [accounts, effectiveQuery, roleFilter, statusFilter, scopeFilter, sortBy, sortDir]);

  const paged = visible.slice((page - 1) * pageSize, page * pageSize);
  const pagedIds = paged.map((a: any) => a.id);
  const allPagedSelected = pagedIds.length > 0 && pagedIds.every((id) => selectedIds.includes(id));

  function toggleSelect(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleSelectAllPaged() {
    if (allPagedSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pagedIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...pagedIds])]);
    }
  }

  function bulkSetActive(active: boolean) {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    mutate(
      active ? "Bulk activated user accounts" : "Bulk deactivated user accounts",
      `${count} account(s)`,
      `Status set to ${active ? "Active" : "Deactivated"}`,
      (state) => {
        state.accounts = state.accounts.map((a: any) =>
          selectedIds.includes(a.id) && a.workspace !== "super_admin" ? { ...a, active } : a,
        );
      },
    );
    setSelectedIds([]);
    toast.success(`${count} non-Super-Admin account(s) updated`);
  }

  function handleRevokeRole(acc: any) {
    if (acc.workspace === "super_admin") {
      toast.error("Primary Super Admin role cannot be revoked here.");
      return;
    }
    updateAccount(acc.id, { active: false, role_revoked: true, last_login: "Role revoked by Super Admin" });
    toast.success(`Role access revoked for ${acc.full_name}`);
  }

  function handleResetAccess(acc: any) {
    mutate(
      "Reset user access credentials",
      `${acc.full_name} (${acc.email})`,
      "Temporary demo access token refreshed",
      (state) => {
        state.accounts = state.accounts.map((a: any) =>
          a.id === acc.id ? { ...a, last_login: "Access reset — Ready to sign in" } : a,
        );
      },
    );
    toast.success(`Access reset issued for ${acc.email}`);
  }

  function updateAccount(id: string, patch: Record<string, any>) {
    const target = accounts.find((a: any) => a.id === id);
    mutate(
      patch.workspace ? "Reassigned user role" : "Updated user account",
      `${target?.full_name} (${target?.email})`,
      Object.entries(patch).map(([k, v]) => `${k}: ${v}`).join(", "),
      (state, store) => {
        state.accounts = state.accounts.map((a: any) => (a.id === id ? { ...a, ...patch } : a));
        if (target) {
          const prevEmailLower = String(target.email || "").toLowerCase();
          const u = (store.User || []).find((row: any) => String(row.email || "").toLowerCase() === prevEmailLower);
          if (u) {
            if (patch.workspace) u.workspace = patch.workspace;
            if (patch.full_name) u.full_name = patch.full_name;
            if (patch.email) u.email = patch.email;
          }
          const nextRole = patch.workspace || target.workspace;
          const nextName = patch.full_name || target.full_name;
          const nextEmail = patch.email || target.email;
          const meta = patch.role_meta || {};

          if (nextRole === "student") {
            const stu = (store.Student || []).find(
              (s: any) => String(s.email || "").toLowerCase() === prevEmailLower,
            );
            if (stu) {
              stu.full_name = nextName;
              stu.email = nextEmail;
              if (meta.phone !== undefined) stu.phone = meta.phone;
              if (meta.school) stu.school = meta.school;
              if (meta.district) stu.district = meta.district;
              if (meta.block) stu.block = meta.block;
              if (meta.institution_category) stu.institution_category = meta.institution_category;
              if (meta.grade) stu.grade = meta.grade;
              if (meta.stream) stu.stream = meta.stream;
              if (meta.gender) stu.gender = meta.gender;
              if (meta.date_of_birth) stu.date_of_birth = meta.date_of_birth;
              stu.updated_date = new Date().toISOString();
              syncAdminStudentsFromStudents(store);
            }
          } else if (nextRole === "counsellor") {
            const syncCoach = (arr: any[] | undefined) => {
              (arr || []).forEach((item: any) => {
                if (String(item.counsellor_email || "").toLowerCase() === prevEmailLower) {
                  item.counsellor_email = nextEmail;
                  item.counsellor_name = nextName;
                }
              });
            };
            syncCoach(store.Student);
            syncCoach(store.CounsellingRequest);
            syncCoach(store.Session);
            syncCoach(store.FollowUp);
            syncCoach(store.GuidanceRecord);
            syncCoach(store.CounsellingGroup);
            syncCoach(state.assignments);
            syncAdminStudentsFromStudents(store);
          }
        }
      },
    );
    toast.success("Account updated & synced to login flow and records");
  }

  function buildScopeSummary(d: RoleDraft) {
    if (d.workspace === "student") return `${d.district} · ${d.school} (${d.grade})`;
    if (d.workspace === "me") return `${d.district} · ${d.employee_id || "M&E"} (${d.assigned_blocks || "All blocks"})`;
    if (d.workspace === "counsellor") return `${d.career_cell || d.district} · ${d.languages || "English"}`;
    if (d.workspace === "admin") return `${d.district} · ${d.designation || d.admin_scope_tier}`;
    if (d.workspace === "client") return `${d.organisation} · ${d.designation} (${d.district})`;
    return d.authority_level || "All districts · Unrestricted";
  }

  function buildRoleMeta(d: RoleDraft) {
    if (d.workspace === "student") {
      return {
        phone: d.phone,
        student_category: d.student_category,
        date_of_birth: d.date_of_birth,
        gender: d.gender,
        school: d.school,
        school_board: d.school_board,
        district: d.district,
        block: d.block,
        institution_category: d.institution_category,
        grade: d.grade,
        stream: d.stream,
        city: d.city,
        pincode: d.pincode,
        preferred_language: d.preferred_language,
        guardian_name: d.guardian_name,
        guardian_phone: d.guardian_phone,
        college_major: d.college_major,
        college_year: d.college_year,
        goals: d.goals,
      };
    }
    if (d.workspace === "me") {
      return {
        employee_id: d.employee_id,
        phone: d.phone,
        district: d.district,
        assigned_blocks: d.assigned_blocks,
        verification_level: d.verification_level,
        academic_year: d.academic_year,
        city: d.city,
        supervisor_name: d.supervisor_name,
      };
    }
    if (d.workspace === "counsellor") {
      return {
        qualification: d.qualification,
        phone: d.phone,
        career_cell: d.career_cell,
        district: d.district,
        city: d.city,
        languages: d.languages,
        cohorts_handled: d.cohorts_handled,
        max_caseload: d.max_caseload,
        years_experience: d.years_experience,
        training_plan: d.training_plan,
        certification_status: d.certification_status,
        certifying_org: d.certifying_org,
        institution: d.career_cell,
      };
    }
    if (d.workspace === "admin") {
      return {
        designation: d.designation,
        employee_code: d.employee_code,
        school_id_ref: d.school_id_ref,
        phone: d.phone,
        district: d.district,
        city: d.city,
        state: d.state,
        admin_scope_tier: d.admin_scope_tier,
        assigned_institutions: d.assigned_institutions,
        permission_preset: d.permission_preset,
      };
    }
    if (d.workspace === "client") {
      return {
        organisation: d.organisation,
        designation: d.designation,
        partner_code: d.partner_code,
        phone: d.phone,
        city: d.city,
        programme_code: d.programme_code,
        district: d.district,
        client_access_tier: d.client_access_tier,
        reporting_frequency: d.reporting_frequency,
      };
    }
    return {
      designation: d.designation,
      department: d.department,
      phone: d.phone,
      authority_level: d.authority_level,
      audit_retention: d.audit_retention,
      mfa_enforced: d.mfa_enforced,
    };
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (accounts.some((a: any) => a.email.toLowerCase() === draft.email.trim().toLowerCase())) {
      toast.error("An account with this email already exists.");
      return;
    }
    if (draft.phone && !/^\d{10}$/.test(draft.phone.replace(/\D/g, ""))) {
      toast.error("Please enter a valid 10-digit mobile number.");
      return;
    }

    const scopeLabel = buildScopeSummary(draft);
    const roleMeta = buildRoleMeta(draft);

    if (draft.workspace === "student") {
      const stu = registerStudentRecord({
        full_name: draft.full_name,
        email: draft.email,
        phone: draft.phone,
        date_of_birth: draft.date_of_birth,
        gender: draft.gender,
        school: draft.school,
        district: draft.district,
        block: draft.block,
        institution_category: draft.institution_category,
        grade: draft.grade,
        stream: draft.stream,
        goals: draft.goals,
        registeredBy: "me",
        actorName: "Super Admin",
      });
      mutate(
        "Provisioned Student registration record",
        `${stu.student_ref} (${stu.full_name})`,
        `${scopeLabel} · Entered Registration Base awaiting M&E verification`,
        (state, store) => {
          state.accounts = state.accounts.map((a: any) =>
            String(a.email || "").toLowerCase() === draft.email.trim().toLowerCase()
              ? { ...a, scope: scopeLabel, role_meta: roleMeta }
              : a,
          );
          if (!store.User.some((u: any) => String(u.email || "").toLowerCase() === draft.email.trim().toLowerCase())) {
            store.User.unshift({
              id: stu.id,
              email: stu.email,
              full_name: stu.full_name,
              role: "student",
              workspace: "student",
            });
          }
        },
      );
    } else {
      mutate(
        `Registered ${WORKSPACES.find((w) => w.key === draft.workspace)?.label || draft.workspace} user`,
        `${draft.full_name} (${draft.email})`,
        scopeLabel,
        (state, store) => {
          const created = {
            id: `acc-${Date.now()}`,
            full_name: draft.full_name.trim(),
            email: draft.email.trim(),
            workspace: draft.workspace,
            scope: scopeLabel,
            role_meta: roleMeta,
            active: true,
            last_login: "Ready to sign in",
          };
          state.accounts.unshift(created);
          store.User.unshift({
            id: created.id,
            email: created.email,
            full_name: created.full_name,
            role: draft.workspace === "admin" || draft.workspace === "super_admin" ? "admin" : draft.workspace,
            workspace: draft.workspace,
            data: roleMeta,
          });
        },
      );
    }
    setOpen(false);
    setDraft(makeEmptyDraft(schools, districts, classes, "student"));
    toast.success(`${WORKSPACES.find((w) => w.key === draft.workspace)?.label || "User"} registered & synced across portal`);
  }

  function openEdit(acc: any) {
    setEditing(acc);
    const meta = acc.role_meta || {};
    setEditDraft({
      ...makeEmptyDraft(schools, districts, classes, acc.workspace || "admin"),
      full_name: acc.full_name || "",
      email: acc.email || "",
      workspace: acc.workspace || "admin",
      scope: acc.scope || "",
      ...meta,
    });
  }

  function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const scopeLabel = buildScopeSummary(editDraft);
    const roleMeta = buildRoleMeta(editDraft);
    updateAccount(editing.id, {
      full_name: editDraft.full_name.trim(),
      email: editDraft.email.trim(),
      workspace: editDraft.workspace,
      scope: scopeLabel,
      role_meta: roleMeta,
    });
    setEditing(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin · Account & role management"
        title="All user accounts"
        description="Create, edit, activate/deactivate and assign roles across Super Admin, Admin, M&E, Counsellor, Client and Student accounts. Changes immediately apply in Sign In."
        actions={
          <Button onClick={() => setOpen(true)}>
            <UserPlus className="mr-1.5 h-4 w-4" /> Create account
          </Button>
        }
      />

      <SectionCard
        title={`Platform accounts (${visible.length})`}
        description="Manage M&E, Admin, Counsellor, Student and Client credentials"
      >
        <div className="space-y-4">
          <FilterBar
            searchValue={query}
            onSearchChange={(v) => { setQuery(v); setPage(1); }}
            searchPlaceholder="Search user name, email or district/scope…"
            selects={[
              {
                key: "role",
                label: "Role",
                value: roleFilter,
                onChange: (v) => { setRoleFilter(v); setPage(1); },
                options: WORKSPACES.map((w) => ({ value: w.key, label: w.label })),
              },
              {
                key: "status",
                label: "Account Status",
                value: statusFilter,
                onChange: (v) => { setStatusFilter(v); setPage(1); },
                options: [
                  { value: "active", label: "Active" },
                  { value: "deactivated", label: "Deactivated" },
                ],
              },
              {
                key: "scope",
                label: "District / Scope",
                value: scopeFilter,
                onChange: (v) => { setScopeFilter(v); setPage(1); },
                options: scopes.map((s) => ({ value: s, label: s })),
              },
            ]}
            sort={{
              value: sortBy,
              dir: sortDir,
              options: [
                { value: "full_name", label: "User name" },
                { value: "workspace", label: "Role" },
              ],
              onChange: setSortBy,
              onToggleDir: () => setSortDir((d) => (d === "asc" ? "desc" : "asc")),
            }}
            onClearAll={() => {
              setQuery("");
              setRoleFilter("all");
              setStatusFilter("all");
              setScopeFilter("all");
              setPage(1);
            }}
            filteredCount={visible.length}
            totalCount={accounts.length}
          />

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs">
              <span><strong>{selectedIds.length}</strong> account(s) selected</span>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => bulkSetActive(true)}>Activate selected</Button>
                <Button size="sm" variant="outline" onClick={() => bulkSetActive(false)}>Deactivate selected</Button>
                <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>Deselect all</Button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="w-9 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all accounts on page"
                      checked={allPagedSelected}
                      onChange={toggleSelectAllPaged}
                    />
                  </th>
                  <th className="py-3">Account</th>
                  <th>Assigned Role</th>
                  <th>Scope / Area</th>
                  <th>Last activity</th>
                  <th>Status</th>
                  <th className="text-right">Controls</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((acc: any) => (
                  <tr key={acc.id} className="border-b last:border-0">
                    <td className="py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${acc.full_name}`}
                        checked={selectedIds.includes(acc.id)}
                        onChange={() => toggleSelect(acc.id)}
                      />
                    </td>
                    <td className="py-3">
                      <p className="font-medium">{acc.full_name}</p>
                      <p className="text-xs text-muted-foreground">{acc.email}</p>
                    </td>
                    <td>
                      <select
                        aria-label={`Role for ${acc.full_name}`}
                        className="h-9 rounded-md border border-input bg-background px-2 text-xs"
                        value={acc.workspace}
                        onChange={(e) => updateAccount(acc.id, { workspace: e.target.value, role_revoked: false })}
                      >
                        {WORKSPACES.map((w) => (
                          <option key={w.key} value={w.key}>{w.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="text-xs text-muted-foreground">
                      <p>{acc.scope}</p>
                      {acc.role_meta?.qualification && (
                        <p className="text-[10.5px] text-primary/80">{acc.role_meta.qualification}</p>
                      )}
                      {acc.role_meta?.employee_id && (
                        <p className="text-[10.5px] text-amber-700">ID: {acc.role_meta.employee_id}</p>
                      )}
                      {acc.role_meta?.organisation && (
                        <p className="text-[10.5px] text-muted-foreground">{acc.role_meta.organisation}</p>
                      )}
                    </td>
                    <td className="text-xs text-muted-foreground">{acc.last_login || "—"}</td>
                    <td>
                      <Badge variant={acc.active ? "default" : "secondary"}>
                        {acc.role_revoked && !acc.active ? "Revoked" : acc.active ? "Active" : "Deactivated"}
                      </Badge>
                    </td>
                    <td className="text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <Button size="sm" variant="ghost" onClick={() => openEdit(acc)}>
                          <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button size="sm" variant="ghost" title="Reset credentials / access" onClick={() => handleResetAccess(acc)}>
                          <KeyRound className="mr-1 h-3.5 w-3.5" /> Reset
                        </Button>
                        {acc.workspace !== "super_admin" && acc.active && (
                          <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => handleRevokeRole(acc)}>
                            <ShieldOff className="mr-1 h-3.5 w-3.5" /> Revoke
                          </Button>
                        )}
                        <Switch
                          aria-label={`${acc.active ? "Deactivate" : "Activate"} ${acc.full_name}`}
                          checked={Boolean(acc.active)}
                          onCheckedChange={(active) => updateAccount(acc.id, { active, role_revoked: !active && acc.role_revoked })}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={visible.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </SectionCard>

      {/* Create Modal with Separate Role-Specific Registration Forms */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Role-specific user registration</DialogTitle>
            <DialogDescription>
              Select a role to load its dedicated registration form (Student, M&amp;E, Counsellor, Admin, Client, or Super Admin).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>1. Select role to register *</Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {WORKSPACES.map((w) => {
                  const Icon = w.icon;
                  const active = draft.workspace === w.key;
                  return (
                    <button
                      key={w.key}
                      type="button"
                      onClick={() => setDraft({ ...draft, workspace: w.key })}
                      className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs transition-colors ${
                        active ? "border-primary bg-primary/10 font-semibold text-primary" : "border-border bg-card hover:border-primary/40"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate">{w.label}</p>
                        <p className="truncate text-[10px] font-normal text-muted-foreground">{w.blurb}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <RoleSpecificFormFields
              draft={draft}
              setDraft={setDraft}
              schools={schools}
              districts={districts}
              blocks={blocks}
              classes={classes}
              academicYears={academicYears}
              isCreate
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">
                Register {WORKSPACES.find((w) => w.key === draft.workspace)?.label} account
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit {WORKSPACES.find((w) => w.key === editDraft.workspace)?.label} account</DialogTitle>
            <DialogDescription>Update role-specific profile, assignment scope or credentials for {editing?.full_name}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sa-ed-role">Assigned Role</Label>
              <select
                id="sa-ed-role"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                value={editDraft.workspace}
                onChange={(e) => setEditDraft({ ...editDraft, workspace: e.target.value })}
              >
                {WORKSPACES.map((w) => (
                  <option key={w.key} value={w.key}>{w.label}</option>
                ))}
              </select>
            </div>
            <RoleSpecificFormFields
              draft={editDraft}
              setDraft={setEditDraft}
              schools={schools}
              districts={districts}
              blocks={blocks}
              classes={classes}
              academicYears={academicYears}
            />
            <DialogFooter>
              <Button type="submit">Save changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
