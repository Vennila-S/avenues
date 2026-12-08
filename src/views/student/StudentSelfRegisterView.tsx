"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/lib/router";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DISTRICTS, GRADES, STREAMS } from "@/lib/avenues";
import { SCHOOLS, getMockStore } from "@/lib/mockData";
import { registerStudentRecord } from "@/lib/demoStoreOps";
import { buildDemoUser, writeDemoSession } from "@/lib/demoAuth";
import { setStoredWorkspace } from "@/lib/workspaces";

export default function StudentSelfRegisterView() {
  const store = getMockStore();
  const selfRegOpen = store._superAdmin?.programmeSettings?.selfRegistrationOpen !== false;
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    date_of_birth: "2008-08-15",
    gender: "female",
    school: SCHOOLS[0].name,
    district: DISTRICTS[0],
    block: SCHOOLS[0].block,
    grade: "Class XI",
    stream: "Science",
    goals: "",
  });
  const [created, setCreated] = useState<any | null>(null);

  function handleSchoolChange(schoolName: string) {
    const matched = SCHOOLS.find((s) => s.name === schoolName);
    setForm((prev) => ({
      ...prev,
      school: schoolName,
      district: matched?.district || prev.district,
      block: matched?.block || prev.block,
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selfRegOpen) {
      toast.error("Self-registration is currently closed by the Super Admin.");
      return;
    }
    const student = registerStudentRecord({
      ...form,
      registeredBy: "student",
      actorName: form.full_name,
    });
    const demoUser = buildDemoUser({
      role: "student",
      email: student.email,
      fullName: student.full_name,
    });
    setStoredWorkspace("student");
    writeDemoSession(demoUser);
    setCreated(student);
    toast.success("Self-registration submitted! Added to Registration Base.");
  }

  return (
    <div className="flex min-h-screen bg-background">
      <AuthBrandPanel />

      <main className="flex w-full flex-col px-6 py-8 sm:px-10 lg:w-[54%] lg:px-14 lg:py-10">
        <div className="flex items-center justify-between">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
          </Link>
          <div className="lg:hidden">
            <Logo size={28} />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center py-6">
          {created ? (
            <div className="rounded-2xl border border-emerald-300 bg-card p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h1 className="mt-4 font-heading text-2xl font-semibold">Registration submitted</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Your profile (<span className="font-semibold text-foreground">{created.student_ref}</span>) is now in the{" "}
                <strong className="text-foreground">Registration Base</strong>. An authorised M&amp;E coordinator will upload your ID proof and verify your record into the{" "}
                <strong className="text-foreground">Programme Base</strong>.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button onClick={() => { window.location.href = "/student"; }}>
                  Open Student workspace <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
                <Button variant="outline" onClick={() => { window.location.href = "/login"; }}>
                  Switch to M&amp;E to verify
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground">
                <GraduationCap className="h-3.5 w-3.5 text-primary" />
                Independent student self-registration
              </div>
              <h1 className="mt-4 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
                Register for EKH-IYEP
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                No ID document upload is required from students — M&amp;E verifies your ID against your school record.
              </p>

              {!selfRegOpen ? (
                <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  Student self-registration is currently disabled in Super Admin Programme Settings.
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="sr-name">Full name</Label>
                    <Input id="sr-name" required placeholder="e.g. Meban Kharlukhi" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sr-email">Email address</Label>
                    <Input id="sr-email" type="email" required placeholder="student@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sr-phone">Phone number</Label>
                    <Input id="sr-phone" required placeholder="98XXXXXXXX" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sr-dob">Date of birth</Label>
                    <Input id="sr-dob" type="date" required value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="sr-school">School or college</Label>
                    <select
                      id="sr-school"
                      value={form.school}
                      onChange={(e) => handleSchoolChange(e.target.value)}
                      className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                    >
                      {SCHOOLS.map((s) => (
                        <option key={s.name} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sr-district">District</Label>
                    <select
                      id="sr-district"
                      value={form.district}
                      onChange={(e) => setForm({ ...form, district: e.target.value })}
                      className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                    >
                      {DISTRICTS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sr-gender">Gender</Label>
                    <select
                      id="sr-gender"
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                      className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                    >
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sr-grade">Class / Year</Label>
                    <select
                      id="sr-grade"
                      value={form.grade}
                      onChange={(e) => setForm({ ...form, grade: e.target.value })}
                      className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                    >
                      {GRADES.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sr-stream">Stream</Label>
                    <select
                      id="sr-stream"
                      value={form.stream}
                      onChange={(e) => setForm({ ...form, stream: e.target.value })}
                      className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                    >
                      {STREAMS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="sr-goals">Career interests (optional)</Label>
                    <Textarea
                      id="sr-goals"
                      rows={2}
                      placeholder="e.g. Allied health, teaching, engineering or local enterprise"
                      value={form.goals}
                      onChange={(e) => setForm({ ...form, goals: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Button type="submit" className="h-11 w-full rounded-xl text-sm font-semibold">
                      Submit registration & open Student workspace
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
