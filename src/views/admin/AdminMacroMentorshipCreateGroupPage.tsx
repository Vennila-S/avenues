"use client";

import { useEffect } from "react";
import { Link, useNavigate, useSearch } from "@/lib/router";
import { ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { MacroProfilingBoard } from "@/components/counsellor/profiling/MacroProfilingBoard";
import { PageHeader } from "@/components/common/PageHeader";
import { getMockStore } from "@/lib/mockData";

const ADMIN_COUNSELLOR_SESSION_KEY = "avenues.admin.macroMentorship.counsellor";

export default function AdminMacroMentorshipCreateGroupPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const search = useSearch<{ counsellor?: string }>();
  const counsellorEmail = String(search.counsellor || "").trim().toLowerCase();

  useEffect(() => {
    if (!counsellorEmail || typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(ADMIN_COUNSELLOR_SESSION_KEY, counsellorEmail);
    } catch {
      // ignore
    }
  }, [counsellorEmail]);

  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);

  const counsellorName = (() => {
    if (!counsellorEmail) return "";
    const store = getMockStore();
    const target = counsellorEmail.toLowerCase();
    const account = (store._superAdmin?.accounts || []).find(
      (a: any) =>
        a.workspace === "counsellor" && String(a.email || "").trim().toLowerCase() === target,
    );
    if (account?.full_name) return account.full_name;
    const fromStudent = studentsQ.items.find(
      (s) => String(s.counsellor_email || "").trim().toLowerCase() === target,
    );
    return fromStudent?.counsellor_name || counsellorEmail;
  })();

  if (!counsellorEmail) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Admin workspace"
          title="Create group"
          description="Task: pick a counsellor on Macro Mentorship first, then return here to create and assign a profiling group."
        />
        <Link
          to="/admin/macro-mentorship"
          className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Macro Mentorship
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/admin/macro-mentorship"
        search={{ counsellor: counsellorEmail }}
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" /> {counsellorName || "Counsellor"}
      </Link>
      <PageHeader
        eyebrow="Admin workspace · Macro Mentorship"
        title="Create group"
        description={`For ${counsellorName || counsellorEmail} — select students, name the profiling group, then save so it moves into Macro Mentorship.`}
      />

      <MacroProfilingBoard
        user={user}
        students={studentsQ.items}
        loading={studentsQ.loading}
        onChanged={studentsQ.refresh}
        assignToCounsellor={{ email: counsellorEmail, name: counsellorName }}
        autoAssignMacro
        createdByRole="admin"
        onGroupSaved={() => {
          navigate({ to: "/admin/macro-mentorship", search: { counsellor: counsellorEmail } });
        }}
      />
    </div>
  );
}
