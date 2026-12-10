"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, FileCheck2, History, Lock, RefreshCw, Settings2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/student/StudentProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DISTRICTS, GRADES, STREAMS } from "@/lib/avenues";
import { SCHOOLS } from "@/lib/mockData";
import { hasRbacPermission } from "@/lib/rbac";
import { formatDateTime } from "@/lib/format";

export default function StudentProfileView() {
  const { student, masterData, correctionHistory, updateProfile } = useStudent();
  const activeSchools = (masterData?.institutions || []).filter((i: any) => i.active !== false);
  const schoolOptions = activeSchools.length ? activeSchools : SCHOOLS;
  const activeDistricts = (masterData?.districts || []).filter((d: any) => d.active !== false).map((d: any) => d.name);
  const districtOptions = activeDistricts.length ? activeDistricts : DISTRICTS;
  const blockOptions = (masterData?.blocks || []).map((b: any) => b.name);
  const classOptions = (masterData?.classes || []).length ? masterData.classes : GRADES;
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    date_of_birth: "",
    gender: "female",
    school: "",
    district: DISTRICTS[0],
    block: "",
    grade: "Class XII",
    stream: "Science",
    goals: "",
    preferred_language: "English",
    notify_email: true,
    notify_sms: true,
    preferred_mode: "online",
  });
  const [correctionNote, setCorrectionNote] = useState("");

  useEffect(() => {
    if (!student) return;
    setForm({
      full_name: student.full_name || "",
      phone: student.phone || "",
      date_of_birth: student.date_of_birth || "",
      gender: student.gender || "female",
      school: student.school || "",
      district: student.district || DISTRICTS[0],
      block: student.block || "Shillong Urban",
      grade: student.grade || "Class XII",
      stream: student.stream || "Undecided",
      goals: student.goals || "",
      preferred_language: student.preferred_language || "English",
      notify_email: student.notify_email !== false,
      notify_sms: student.notify_sms !== false,
      preferred_mode: student.preferred_mode || "online",
    });
  }, [student]);

  if (!student) return null;

  const verified = student.registration_status === "verified";
  const underReview =
    student.registration_status === "pending_verification" || student.registration_status === "resubmitted";
  const returned = student.registration_status === "returned" || student.registration_status === "exception";
  const canEditOwn = hasRbacPermission("student", "student_records_correct", "edit");

  function handleSave(e: React.FormEvent, resubmit = false) {
    e.preventDefault();
    if (!canEditOwn) {
      toast.error("Profile editing is currently restricted for Students in Super Admin RBAC Permissions.");
      return;
    }
    if (resubmit && !correctionNote.trim()) {
      toast.error("Please summarise what you corrected before resubmitting to M&E.");
      return;
    }
    updateProfile(form, {
      resubmitForVerification: resubmit,
      correctionNote: correctionNote.trim(),
    });
    if (resubmit) {
      setCorrectionNote("");
      toast.success("Corrected details resubmitted to M&E queue for re-verification!");
    } else {
      toast.success("Student profile & settings updated");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My profile, registration & settings"
        title="Profile, verification & correction workflow"
        description="View your Registration Base vs Programme Base status, update details returned by M&E, track verification history and configure preferences."
      />

      {returned && (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/5 p-4 text-xs">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <div>
              <p className="text-sm font-semibold text-destructive">
                Correction required · Returned by M&amp;E
              </p>
              <p className="mt-1 text-foreground">
                <strong>M&amp;E remarks:</strong> {student.verification_note || "Please verify your Date of Birth, School, and Contact information."}
              </p>
              <p className="mt-1 text-muted-foreground">
                Update the permitted fields in the Profile tab, describe your fix, and click <strong>Save &amp; resubmit to M&amp;E</strong> to return your record to the verification queue.
              </p>
            </div>
          </div>
        </div>
      )}

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList className="h-auto flex-wrap justify-start gap-1 rounded-xl border border-border/80 bg-secondary/50 p-1.5">
          <TabsTrigger value="profile" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Profile
          </TabsTrigger>
          <TabsTrigger value="tracker" className="rounded-lg data-[state=active]:bg-sky-600 data-[state=active]:text-white">
            M&amp;E tracker
          </TabsTrigger>
          <TabsTrigger value="settings" className="rounded-lg data-[state=active]:bg-violet-600 data-[state=active]:text-white">
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-4">
          <SectionCard tone="ember" title="Personal & academic details" description="Keep your class, stream and career goals up to date">
            <form onSubmit={(e) => handleSave(e, returned)} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="sp-name">Full name</Label>
                <Input id="sp-name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-email">Registered email</Label>
                <Input id="sp-email" value={student.email} disabled className="bg-secondary/40" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-phone">Phone number</Label>
                <Input id="sp-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-dob">Date of birth</Label>
                <Input id="sp-dob" type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-gender">Gender</Label>
                <select
                  id="sp-gender"
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-school">Institution / School</Label>
                <select
                  id="sp-school"
                  value={form.school}
                  onChange={(e) => {
                    const schoolName = e.target.value;
                    const matched = schoolOptions.find((s: any) => s.name === schoolName);
                    setForm({
                      ...form,
                      school: schoolName,
                      district: matched?.district || form.district,
                      block: matched?.block || form.block,
                    });
                  }}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {schoolOptions.map((s: any) => (
                    <option key={s.name} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                  {!schoolOptions.some((s: any) => s.name === form.school) && form.school && (
                    <option value={form.school}>{form.school}</option>
                  )}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-district">District</Label>
                <select
                  id="sp-district"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {districtOptions.map((d: string) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-block">Block</Label>
                {blockOptions.length > 0 ? (
                  <select
                    id="sp-block"
                    value={form.block}
                    onChange={(e) => setForm({ ...form, block: e.target.value })}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {blockOptions.map((b: string) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                    {form.block && !blockOptions.includes(form.block) && (
                      <option value={form.block}>{form.block}</option>
                    )}
                  </select>
                ) : (
                  <Input id="sp-block" value={form.block} onChange={(e) => setForm({ ...form, block: e.target.value })} />
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-grade">Class / Year</Label>
                <select
                  id="sp-grade"
                  value={form.grade}
                  onChange={(e) => setForm({ ...form, grade: e.target.value })}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {classOptions.map((g: string) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-stream">Stream</Label>
                <select
                  id="sp-stream"
                  value={form.stream}
                  onChange={(e) => setForm({ ...form, stream: e.target.value })}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {STREAMS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="sp-goals">Career interests & goals</Label>
                <Textarea
                  id="sp-goals"
                  rows={3}
                  value={form.goals}
                  onChange={(e) => setForm({ ...form, goals: e.target.value })}
                  placeholder="Share the courses, careers or skills you want to explore"
                />
              </div>
              {returned && (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="sp-correction">Correction summary for M&amp;E reviewer (required to resubmit)</Label>
                  <Input
                    id="sp-correction"
                    value={correctionNote}
                    onChange={(e) => setCorrectionNote(e.target.value)}
                    placeholder="e.g. Updated Date of Birth as per school register to 2008-05-14"
                  />
                </div>
              )}
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                {returned ? (
                  <>
                    <Button type="submit">
                      <RefreshCw className="mr-1.5 h-4 w-4" /> Save &amp; resubmit to M&amp;E
                    </Button>
                    <Button type="button" variant="outline" onClick={(e) => handleSave(e, false)}>
                      Save draft only
                    </Button>
                  </>
                ) : (
                  <Button type="submit">Save profile changes</Button>
                )}
              </div>
            </form>
          </SectionCard>
        </TabsContent>

        <TabsContent value="tracker" className="space-y-4">
          <SectionCard
            tone="sky"
            title="Registration & M&E verification tracker"
            description="Every submitted student enters the Registration Base. Only M&E-verified students enter the Programme Base."
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-orange-300/80 bg-gradient-to-br from-orange-50 via-card to-card p-4 shadow-[var(--surface-shadow)]">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-orange-900">Step 1 · Registration Base</p>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-orange-950">
                  <CheckCircle2 className="h-4 w-4 text-primary" /> Submitted
                </p>
                <p className="mt-1 text-xs text-orange-900/75">
                  Reference <span className="font-medium text-foreground">{student.student_ref}</span> · Registered on {student.registered_on}
                </p>
              </div>

              <div
                className={`rounded-2xl border p-4 shadow-[var(--surface-shadow)] ${
                  verified || underReview
                    ? "border-sky-300 bg-gradient-to-br from-sky-50 via-card to-card"
                    : returned
                      ? "border-rose-300 bg-gradient-to-br from-rose-50 via-card to-card"
                      : "border-amber-300 bg-gradient-to-br from-amber-50 via-card to-card"
                }`}
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Step 2 · M&E Document Review</p>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold">
                  {verified ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" /> ID document verified
                    </>
                  ) : returned ? (
                    <>
                      <ShieldAlert className="h-4 w-4 text-destructive" /> Returned / Exception
                    </>
                  ) : (
                    <>
                      <Clock className="h-4 w-4 text-amber-600" /> {underReview ? "Under M&E review" : "Awaiting M&E check"}
                    </>
                  )}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {student.verification_note || "An M&E officer verifies your details and attaches your ID document."}
                </p>
              </div>

              <div
                className={`rounded-2xl border p-4 shadow-[var(--surface-shadow)] ${
                  verified
                    ? "border-emerald-300 bg-gradient-to-br from-emerald-50 via-card to-card"
                    : "border-slate-300 bg-gradient-to-br from-slate-50 via-card to-card"
                }`}
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Step 3 · Programme Base</p>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold">
                  {verified ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Active in Programme Base
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4 text-muted-foreground" /> Pending M&E approval
                    </>
                  )}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {verified ? `Verified on ${student.verified_on}` : "Automatically updates once M&E completes verification."}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-300/70 bg-gradient-to-br from-violet-50 via-card to-card p-4 shadow-[var(--surface-shadow)]">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-300 bg-violet-100 text-violet-900">
                  <FileCheck2 className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-violet-950">Student identification document (Managed by M&E)</p>
                  <p className="mt-0.5 text-xs text-violet-900/75">
                    {student.id_document
                      ? `${student.id_document.type}: ${student.id_document.name} · Uploaded by ${student.id_document.uploaded_by} on ${student.id_document.uploaded_at}`
                      : "No ID document attached yet. Students are not required to upload ID documents themselves — your M&E coordinator uploads and verifies it."}
                  </p>
                </div>
              </div>
              <Badge
                className={
                  student.id_document
                    ? "border-emerald-300 bg-emerald-100 text-emerald-950"
                    : "border-violet-300 bg-violet-100 text-violet-950"
                }
              >
                {student.id_document ? "M&E Verified File" : "M&E Upload Only"}
              </Badge>
            </div>
          </SectionCard>

          <SectionCard
            tone="neutral"
            title={`Verification & correction history (${correctionHistory.length})`}
            description="Chronological audit trail of M&E document checks, return remarks and resubmissions"
            action={<History className="h-4 w-4 text-primary" />}
          >
            {correctionHistory.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">No verification or correction events recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[660px] text-left text-xs">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="py-2.5">Date &amp; time</th>
                      <th>Action / Field</th>
                      <th>Record ref</th>
                      <th>Performed by</th>
                      <th>Status</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {correctionHistory.map((item: any) => (
                      <tr key={item.id} className="border-b last:border-0">
                        <td className="py-2.5 text-muted-foreground">{formatDateTime(item.at)}</td>
                        <td className="font-medium">{item.field_label}</td>
                        <td className="font-mono text-[11px]">{item.student_ref}</td>
                        <td>{item.by}</td>
                        <td><Badge variant="outline">{String(item.record_status || "recorded").replaceAll("_", " ")}</Badge></td>
                        <td className="text-muted-foreground">{item.reason} {item.next && item.next !== "—" ? `(${item.next})` : ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <SectionCard
            tone="violet"
            title="Profile & notification settings"
            description="Manage your communication preferences"
            action={<Settings2 className="h-4 w-4 text-primary" />}
          >
            <div className="mx-auto max-w-lg space-y-3 text-xs">
              <div className="space-y-1">
                <Label htmlFor="sp-lang">Preferred guidance language</Label>
                <select
                  id="sp-lang"
                  value={form.preferred_language}
                  onChange={(e) => {
                    const next = { ...form, preferred_language: e.target.value };
                    setForm(next);
                    updateProfile({ preferred_language: e.target.value });
                    toast.success("Language preference saved");
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                >
                  <option value="English">English</option>
                  <option value="Khasi">Khasi</option>
                  <option value="Garo">Garo</option>
                  <option value="Hindi">Hindi</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-violet-200 bg-card p-2.5 shadow-[var(--surface-shadow-sm)]">
                <span>Session &amp; M&amp;E email alerts</span>
                <Switch
                  checked={form.notify_email}
                  onCheckedChange={(val) => {
                    setForm((p) => ({ ...p, notify_email: val }));
                    updateProfile({ notify_email: val });
                  }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-violet-200 bg-card p-2.5 shadow-[var(--surface-shadow-sm)]">
                <span>SMS appointment reminders</span>
                <Switch
                  checked={form.notify_sms}
                  onCheckedChange={(val) => {
                    setForm((p) => ({ ...p, notify_sms: val }));
                    updateProfile({ notify_sms: val });
                  }}
                />
              </div>
            </div>
          </SectionCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}
