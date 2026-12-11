"use client";

import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "@/lib/router";
import { toast } from "sonner";
import { ArrowLeft, Download } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { Loading } from "@/components/common/Loading";
import { PageHeader } from "@/components/common/PageHeader";
import { Btn, Chip, Detail, EmptyRow, Panel } from "@/components/counsellor/ui";
import { GroupSession } from "@/components/counsellor/groups/GroupSession";
import { downloadGroupSessionReport } from "@/lib/groupSessionPdf";
import { cohortLabel, cohortShort, fmtDate, fmtTime, labelFor, toneFor } from "@/lib/counsellor";

function CounsellorGroupDetailPage() {
  const routeParams = useParams();
  const navigate = useNavigate();
  const [downloading, setDownloading] = useState(false);
  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);

  const groupId = useMemo(() => {
    const raw = routeParams?.groupId;
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (!value || value === "$groupId") return "";
    try {
      return decodeURIComponent(String(value));
    } catch {
      return String(value);
    }
  }, [routeParams]);

  const group = useMemo(
    () => groupsQ.items.find((row) => row.group_ref === groupId || row.id === groupId),
    [groupsQ.items, groupId],
  );

  const participantsQ = useCollection(
    () =>
      group?.group_ref
        ? base44.entities.GroupParticipant.filter({ group_ref: group.group_ref }, { limit: 100 })
        : Promise.resolve([]),
    [group?.group_ref],
  );

  const members = useMemo(() => {
    if (!group) return [];
    if (participantsQ.items.length > 0) return participantsQ.items;
    const byRef = Object.fromEntries(studentsQ.items.map((student) => [student.student_ref || student.id, student]));
    return (group.member_refs || []).map((ref) => {
      const student = byRef[ref];
      const attendance = (group.present_refs || []).includes(ref)
        ? "present"
        : (group.absent_refs || []).includes(ref)
          ? "absent"
          : (group.excused_refs || []).includes(ref)
            ? "excused"
            : "not_confirmed";
      return {
        id: ref,
        student_ref: ref,
        student_name: student?.full_name || "Student record",
        class_year: student?.grade || "",
        attendance,
      };
    });
  }, [participantsQ.items, studentsQ.items, group]);

  if (groupsQ.loading) return <Loading label="Loading the group session…" />;

  if (!group) {
    return (
      <EmptyRow
        title="Group not found"
        description="This group may belong to another counsellor's caseload."
        action={
          <Link to="/counsellor/groups" className="text-[11.5px] font-medium text-primary hover:underline">
            Back to group counselling
          </Link>
        }
      />
    );
  }

  async function handleDownloadReport() {
    if (downloading) return;
    setDownloading(true);
    try {
      const filename = await downloadGroupSessionReport(group, members);
      toast.success(`Downloaded ${filename}`);
    } catch (error) {
      console.error(error);
      toast.error("Could not generate the group session report");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link
        to="/counsellor/groups"
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Group counselling
      </Link>

      <PageHeader
        eyebrow={`Counsellor workspace · ${group.group_ref} · ${cohortLabel(group.cohort)}`}
        title={group.name}
        description={`${group.institution || "Institution not recorded"} · ${group.block || "Block not recorded"} · ${group.member_count || (group.member_refs || []).length} students — review members, complete the session, submit documentation, and download the group report when ready.`}
        actions={
          <>
            <Chip tone={toneFor(group.status)} dot>
              {labelFor(group.status)}
            </Chip>
            <Chip tone={group.documentation_status === "submitted" ? "positive" : "caution"}>
              Documentation {group.documentation_status === "submitted" ? "submitted" : "pending"}
            </Chip>
            {group.cross_institution && <Chip tone="caution">Cross-institution</Chip>}
            {group.status === "completed" && (
              <Btn onClick={handleDownloadReport} disabled={downloading}>
                <Download className="h-3 w-3" aria-hidden="true" />
                {downloading ? "Preparing…" : "Download session report"}
              </Btn>
            )}
          </>
        }
      />

      <div className="rounded-xl border border-border bg-card px-5 py-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Detail label="Profile theme" value={group.profile_theme || "—"} />
          <Detail label="Schedule" value={`${fmtDate(group.scheduled_date)} · ${fmtTime(group.start_time)}–${fmtTime(group.end_time)}`} />
          <Detail label="Venue" value={group.venue || (group.mode === "online" ? "Online" : "To be confirmed")} />
          <Detail label="Counsellor" value={group.counsellor_name || "—"} />
        </div>
      </div>

      {group.objective && (
        <Panel eyebrow="Objective" title="What this session set out to do">
          <p className="text-[12px] leading-relaxed">{group.objective}</p>
          {group.purpose && <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">{group.purpose}</p>}
          {group.cross_institution_reason && (
            <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-[10.5px] leading-snug text-amber-900">
              Cross-institution reason: {group.cross_institution_reason}
            </p>
          )}
        </Panel>
      )}

      <GroupSession
        group={group}
        students={studentsQ.items}
        participants={participantsQ.items}
        onSaved={() => {
          groupsQ.refresh();
          participantsQ.refresh();
          studentsQ.refresh();
        }}
        onCompleted={() => {
          groupsQ.refresh();
          navigate({ to: "/counsellor/groups", search: { tab: "completed" } });
        }}
      />

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        Cohort {cohortShort(group.cohort)} · session record held on the shared student file. Confidential individual
        counselling notes never appear on a group record.
      </p>
    </div>
  );
}

export default CounsellorGroupDetailPage;
