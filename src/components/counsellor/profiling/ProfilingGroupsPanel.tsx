"use client";

import { useMemo, useState } from "react";
import { Link, useNavigate } from "@/lib/router";
import { Download, Eye, Layers3, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Loading } from "@/components/common/Loading";
import { Btn, Chip, EmptyRow, Panel, Segmented } from "@/components/counsellor/ui";
import { cohortShort, fmtDate } from "@/lib/counsellor";
import { MACRO_PROFILE_BY_KEY, type MacroProfileKey, effectiveMacroOf } from "@/lib/macroProfiling";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf } from "@/lib/reportExports";
import { cn } from "@/lib/utils";

type Props = {
  user: any;
  students: any[];
  groups: any[];
  loading?: boolean;
  onChanged?: () => void;
};

const EXPORT_COLUMNS = [
  { key: "group_name", label: "Group name" },
  { key: "macro", label: "Macro profile" },
  { key: "member_count", label: "Students" },
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "institution", label: "Institution" },
  { key: "cohort", label: "Cohort" },
  { key: "student_name", label: "Student" },
  { key: "student_ref", label: "Reference" },
  { key: "school", label: "School" },
  { key: "student_macro", label: "Student macro" },
];

function buildExportRows(groups: any[], students: any[]) {
  const byRef = new Map(students.map((s) => [s.student_ref || s.id, s]));
  const rows: Record<string, unknown>[] = [];
  for (const group of groups) {
    const macro = MACRO_PROFILE_BY_KEY[group.macro_profile_key as MacroProfileKey];
    const refs: string[] = group.member_refs || [];
    if (!refs.length) {
      rows.push({
        group_name: group.name,
        macro: macro ? `${macro.shortLabel} — ${macro.label}` : group.macro_profile_key || "",
        member_count: 0,
        district: group.district || "",
        block: group.block || "",
        institution: group.institution || "",
        cohort: cohortShort(group.cohort) || group.cohort || "",
        student_name: "",
        student_ref: "",
        school: "",
        student_macro: "",
      });
      continue;
    }
    for (const ref of refs) {
      const student = byRef.get(ref);
      const studentMacro = student ? effectiveMacroOf(student) : null;
      rows.push({
        group_name: group.name,
        macro: macro ? `${macro.shortLabel} — ${macro.label}` : group.macro_profile_key || "",
        member_count: refs.length,
        district: group.district || student?.district || "",
        block: group.block || student?.block || "",
        institution: group.institution || student?.school || "",
        cohort: cohortShort(group.cohort) || group.cohort || "",
        student_name: student?.full_name || ref,
        student_ref: ref,
        school: student?.school || "",
        student_macro: studentMacro ? studentMacro.shortLabel : "",
      });
    }
  }
  return rows;
}

export function ProfilingGroupsPanel({ user, students, groups, loading, onChanged }: Props) {
  const navigate = useNavigate();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<"pdf" | "excel" | "csv">("pdf");

  const mine = useMemo(() => {
    const isAdmin = user?.role === "admin";
    return groups.filter((g) => isAdmin || !g.counsellor_email || g.counsellor_email === user?.email);
  }, [groups, user]);

  const active = mine.find((g) => g.id === activeId) || null;
  const activeMembers = useMemo(() => {
    if (!active) return [];
    const refs = new Set(active.member_refs || []);
    return students.filter((s) => refs.has(s.student_ref || s.id));
  }, [active, students]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleAll() {
    if (selectedIds.length === mine.length) setSelectedIds([]);
    else setSelectedIds(mine.map((g) => g.id));
  }

  function exportGroups(list: any[]) {
    if (!list.length) {
      toast.error("Select at least one profiling group to export");
      return;
    }
    const rows = buildExportRows(list, students);
    const names = list.map((g) => g.name).join(", ");
    const base = list.length === 1 ? `profiling-${list[0].name}` : `profiling-groups-${list.length}`;
    const meta: Array<[string, string]> = [
      ["Counsellor", user?.full_name || user?.email || ""],
      ["Groups", String(list.length)],
      ["Exported", new Date().toLocaleString("en-IN")],
    ];
    try {
      if (exportFormat === "csv") downloadTableCsv(base, EXPORT_COLUMNS, rows, meta);
      else if (exportFormat === "excel") downloadTableExcel(base, "Profiling", EXPORT_COLUMNS, rows, meta);
      else downloadTablePdf(base, "Profiling groups", names, EXPORT_COLUMNS, rows, meta);
      toast.success(`Exported ${list.length} group${list.length === 1 ? "" : "s"} as ${exportFormat.toUpperCase()}`);
    } catch (err: any) {
      toast.error(err?.message || "Export failed");
    }
  }

  async function removeGroup(group: any) {
    try {
      await base44.entities.ProfilingGroup.update(group.id, { status: "archived" });
      if (activeId === group.id) setActiveId(null);
      setSelectedIds((prev) => prev.filter((id) => id !== group.id));
      toast.success(`Removed “${group.name}”`);
      onChanged?.();
    } catch (err: any) {
      toast.error(err?.message || "Could not remove group");
    }
  }

  function scheduleSession(group: any) {
    const refs = (group.member_refs || []).join(",");
    navigate({
      to: "/counsellor/groups/new",
      search: {
        path: "profiling",
        profilingGroupId: group.id,
        macro: group.macro_profile_key || "",
        refs,
      },
    });
  }

  if (loading) return <Loading label="Loading profiling groups…" />;

  const visible = mine.filter((g) => g.status !== "archived");

  return (
    <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
      <Panel
        title="Saved profiling groups"
        description="Groups you named while profiling. Open one for details, or export one or many as PDF, Excel or CSV."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="neutral">{visible.length} groups</Chip>
            <Chip tone={selectedIds.length ? "positive" : "neutral"}>{selectedIds.length} selected</Chip>
          </div>
        }
      >
        {visible.length === 0 ? (
          <EmptyRow
            title="No profiling groups yet"
            description="On the Profiles tab, select students who share any one filter — macro, district, block, institution or cohort — then save a named group."
          />
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <Btn variant="outline" onClick={toggleAll}>
                {selectedIds.length === visible.length ? "Clear selection" : "Select all"}
              </Btn>
              <div className="flex flex-wrap items-center gap-2">
                <Segmented
                  options={[
                    { key: "pdf", label: "PDF" },
                    { key: "excel", label: "Excel" },
                    { key: "csv", label: "CSV" },
                  ]}
                  value={exportFormat}
                  onChange={(key) => setExportFormat(key as "pdf" | "excel" | "csv")}
                />
                <Btn
                  onClick={() =>
                    exportGroups(
                      selectedIds.length
                        ? visible.filter((g) => selectedIds.includes(g.id))
                        : active
                          ? [active]
                          : [],
                    )
                  }
                  disabled={!selectedIds.length && !active}
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </Btn>
              </div>
            </div>

            <ul className="divide-y divide-border/70 rounded-xl border border-border">
              {visible.map((group) => {
                const macro = MACRO_PROFILE_BY_KEY[group.macro_profile_key as MacroProfileKey];
                const selected = selectedIds.includes(group.id);
                const open = activeId === group.id;
                return (
                  <li
                    key={group.id}
                    className={cn(
                      "flex flex-wrap items-start gap-3 px-3 py-3",
                      open && "bg-secondary/40",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleSelect(group.id)}
                      className="mt-1 h-4 w-4 rounded border-border"
                      aria-label={`Select ${group.name}`}
                    />
                    <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setActiveId(group.id)}>
                      <p className="text-[13px] font-medium text-foreground">{group.name}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {macro ? `${macro.shortLabel} · ${macro.label}` : "Macro not set"} ·{" "}
                        {(group.member_refs || []).length} students
                        {group.district ? ` · ${group.district}` : ""}
                        {group.block ? ` · ${group.block}` : ""}
                        {group.institution ? ` · ${group.institution}` : ""}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                        Saved {fmtDate(group.created_date)}
                      </p>
                    </button>
                    <div className="flex flex-wrap gap-1.5">
                      <Btn variant="outline" onClick={() => setActiveId(group.id)}>
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </Btn>
                      <Btn variant="outline" onClick={() => scheduleSession(group)}>
                        <Users className="h-3.5 w-3.5" />
                        Session
                      </Btn>
                      <Btn variant="ghost" onClick={() => removeGroup(group)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Btn>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Panel>

      <Panel
        eyebrow="Group detail"
        title={active?.name || "Select a group"}
        description={
          active
            ? "Students in this profiling group and their macro assignments."
            : "Click a group to see who is in it and export or schedule a session."
        }
      >
        {!active ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <Layers3 className="h-8 w-8 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">No group selected</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {(() => {
                const macro = MACRO_PROFILE_BY_KEY[active.macro_profile_key as MacroProfileKey];
                return macro ? <Chip tone="ember">{macro.shortLabel}</Chip> : null;
              })()}
              <Chip tone="neutral">{activeMembers.length} students</Chip>
              {active.district ? <Chip tone="info">{active.district}</Chip> : null}
              {active.block ? <Chip tone="neutral">{active.block}</Chip> : null}
              {active.institution ? <Chip tone="info">{active.institution}</Chip> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Btn variant="outline" onClick={() => exportGroups([active])}>
                <Download className="mr-1 h-3.5 w-3.5" />
                Export this group
              </Btn>
              <Btn onClick={() => scheduleSession(active)}>Create group session</Btn>
            </div>
            <ul className="divide-y divide-border/70 rounded-xl border border-border">
              {activeMembers.length === 0 ? (
                <li className="px-3 py-4 text-[12px] text-muted-foreground">No students linked.</li>
              ) : (
                activeMembers.map((student) => {
                  const macro = effectiveMacroOf(student);
                  return (
                    <li key={student.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
                      <div className="min-w-0">
                        <Link
                          to="/counsellor/students/$studentRef"
                          params={{ studentRef: student.student_ref || student.id }}
                          className="text-[13px] font-medium text-foreground hover:text-primary"
                        >
                          {student.full_name}
                        </Link>
                        <p className="text-[11px] text-muted-foreground">
                          {student.student_ref} · {cohortShort(student.cohort)} · {student.school || "—"}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] font-medium text-foreground">
                        {macro?.shortLabel || "—"}
                      </span>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        )}
      </Panel>
    </div>
  );
}
