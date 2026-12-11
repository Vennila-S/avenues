"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { CheckCircle2, Save, Users } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { KpiFigure } from "@/components/common/KpiFigure";
import { Loading } from "@/components/common/Loading";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { Btn, Chip, inputCls } from "@/components/counsellor/ui";
import type { KpiCardTone } from "@/lib/kpi-tones";
import { COHORTS, cohortShort, nextRef, scopedStudents } from "@/lib/counsellor";
import { CAREER_CLUSTER_BY_KEY, type CareerClusterKey } from "@/lib/careerReport";
import {
  MACRO_PROFILES,
  MACRO_PROFILE_BY_KEY,
  type MacroProfileKey,
  effectiveMacroOf,
  isMacroConfirmed,
  studentIsAssessed,
  suggestedMacroOf,
  topClusterKeyOf,
} from "@/lib/macroProfiling";
import { getMockStore, persistMockStore } from "@/lib/mockData";
import { cn } from "@/lib/utils";

type Props = {
  user: any;
  students: any[];
  loading?: boolean;
  onChanged?: () => void;
  onGroupSaved?: () => void;
  /** Scope caseload + ownership to this counsellor (admin Macro Mentorship create). */
  assignToCounsellor?: { email: string; name?: string } | null;
  /** Mark the saved group as Macro Mentorship–assigned immediately. */
  autoAssignMacro?: boolean;
  createdByRole?: "admin" | "counsellor";
};

const compactSelect =
  "h-7 w-full rounded-md border border-input/90 bg-card px-2 text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-ring/30 focus:border-primary/40";
const compactInput =
  "h-7 w-full rounded-md border border-input/90 bg-card px-2 text-[11px] text-foreground placeholder:text-muted-foreground/80 focus:outline-none focus:ring-1 focus:ring-ring/30 focus:border-primary/40";

const MACRO_KPI_TONES: Record<MacroProfileKey, KpiCardTone> = {
  technology: "info",
  biology: "positive",
  commerce: "ember",
  psychology: "violet",
  legal: "caution",
};

function distinctLocations(students: any[], field: "district" | "block" | "school") {
  return [...new Set(students.map((s) => String(s[field] || "").trim()).filter(Boolean))];
}

function sharedMacroKey(picked: any[], drafts: Record<string, MacroProfileKey>) {
  const macros = [
    ...new Set(picked.map((s) => effectiveMacroOf(s)?.key || drafts[s.id]).filter(Boolean)),
  ] as MacroProfileKey[];
  return macros.length === 1 ? macros[0] : null;
}

/** Filters are independent — grouping only needs 2+ selected students. */
function groupSaveError(picked: any[]) {
  if (picked.length < 2) return "Select at least 2 students";
  return null;
}

export function MacroProfilingBoard({
  user,
  students,
  loading,
  onChanged,
  onGroupSaved,
  assignToCounsellor = null,
  autoAssignMacro = false,
  createdByRole,
}: Props) {
  const [macroFilter, setMacroFilter] = useState<MacroProfileKey | "">("");
  const [cohort, setCohort] = useState("");
  const [district, setDistrict] = useState("");
  const [block, setBlock] = useState("");
  const [institution, setInstitution] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Record<string, MacroProfileKey>>({});
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState("");
  const [namingOpen, setNamingOpen] = useState(false);
  const [savingGroup, setSavingGroup] = useState(false);

  const caseload = useMemo(() => {
    const targetEmail = String(assignToCounsellor?.email || "")
      .trim()
      .toLowerCase();
    if (targetEmail) {
      const mine = students.filter(
        (student) =>
          student.registration_status === "verified" &&
          Boolean(student.counsellor_email) &&
          String(student.counsellor_email).trim().toLowerCase() === targetEmail,
      );
      // Demo fallback: if this counsellor email has no caseload yet, still allow admin to form a group
      // from verified assessed students — ownership is stamped to assignToCounsellor on save.
      if (mine.length > 0) return mine;
      return students.filter(
        (student) =>
          student.registration_status === "verified" &&
          ["completed", "reviewed"].includes(student.assessment_status) &&
          Boolean(student.counsellor_email),
      );
    }
    return scopedStudents(students, user);
  }, [assignToCounsellor?.email, students, user]);
  const assessed = useMemo(() => caseload.filter(studentIsAssessed), [caseload]);

  // Independent option lists — no cascade between district / block / institution.
  const districts = useMemo(
    () => [...new Set(assessed.map((s) => String(s.district || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [assessed],
  );
  const blocks = useMemo(
    () => [...new Set(assessed.map((s) => String(s.block || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [assessed],
  );
  const institutions = useMemo(
    () => [...new Set(assessed.map((s) => String(s.school || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [assessed],
  );

  const counts = useMemo(() => {
    const map = Object.fromEntries(MACRO_PROFILES.map((m) => [m.key, 0])) as Record<MacroProfileKey, number>;
    for (const student of assessed) {
      const macro = effectiveMacroOf(student);
      if (macro) map[macro.key] += 1;
    }
    return map;
  }, [assessed]);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return assessed
      .map((student) => {
        const topKey = topClusterKeyOf(student);
        const suggested = suggestedMacroOf(student);
        const effective = effectiveMacroOf(student);
        const draft = drafts[student.id] || (effective?.key as MacroProfileKey | undefined);
        const notes = notesDrafts[student.id] ?? student.macro_profile_notes ?? "";
        return { student, topKey, suggested, effective, draft, notes, confirmed: isMacroConfirmed(student) };
      })
      .filter((row) => {
        if (macroFilter && row.effective?.key !== macroFilter && row.draft !== macroFilter) return false;
        if (cohort && row.student.cohort !== cohort) return false;
        if (district && row.student.district !== district) return false;
        if (block && row.student.block !== block) return false;
        if (institution && row.student.school !== institution) return false;
        if (!term) return true;
        const hay =
          `${row.student.full_name} ${row.student.student_ref || ""} ${row.student.district || ""} ${row.student.block || ""} ${row.student.school || ""} ${row.effective?.persona || ""}`.toLowerCase();
        return hay.includes(term);
      });
  }, [assessed, block, cohort, district, drafts, institution, macroFilter, notesDrafts, search]);

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleAllVisible() {
    const ids = rows.map((r) => r.student.id);
    const allOn = ids.length > 0 && ids.every((id) => selected.includes(id));
    setSelected(allOn ? selected.filter((id) => !ids.includes(id)) : [...new Set([...selected, ...ids])]);
  }

  async function saveMacro(student: any, macroKey: MacroProfileKey, notes: string) {
    setSavingId(student.id);
    try {
      const stamp = new Date().toISOString();
      const patch: Record<string, unknown> = {
        macro_profile_key: macroKey,
        macro_profile_source: "counsellor",
        macro_profile_set_at: stamp,
        macro_profile_notes: notes.trim(),
        macro_profile_set_by: user?.email || user?.full_name || "counsellor",
      };
      if (student.edited_career_plan && typeof student.edited_career_plan === "object") {
        patch.edited_career_plan = {
          ...student.edited_career_plan,
          macro_profile_key: macroKey,
          updated_at: stamp,
          updated_by: user?.email || user?.full_name || "counsellor",
        };
      }
      await base44.entities.Student.update(student.id, patch);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[student.id];
        return next;
      });
      setNotesDrafts((prev) => {
        const next = { ...prev };
        delete next[student.id];
        return next;
      });
      toast.success(`Macro updated for ${student.full_name}`);
      onChanged?.();
    } catch (err: any) {
      toast.error(err?.message || "Could not save macro profile");
    } finally {
      setSavingId(null);
    }
  }

  function acceptSuggested(student: any, notes: string) {
    const suggested = suggestedMacroOf(student);
    if (!suggested) {
      toast.error("No assessment cluster to map yet");
      return;
    }
    void saveMacro(student, suggested.key, notes);
  }

  const selectedStudents = useMemo(
    () => assessed.filter((s) => selected.includes(s.id)),
    [assessed, selected],
  );

  const groupBlockReason = useMemo(
    () => groupSaveError(selectedStudents),
    [selectedStudents],
  );

  function openSaveGroup() {
    const picked = selectedStudents;
    const err = groupSaveError(picked);
    if (err) {
      toast.error(err);
      return;
    }
    const macroKey = sharedMacroKey(picked, drafts);
    const macro = macroKey ? MACRO_PROFILES.find((m) => m.key === macroKey) : null;
    const place =
      distinctLocations(picked, "school")[0] ||
      distinctLocations(picked, "block")[0] ||
      distinctLocations(picked, "district")[0] ||
      "";
    const placeShort = place
      ? place.replace(/ Higher Secondary School$/i, "").replace(/ Secondary School$/i, "")
      : "";
    const cohorts = [...new Set(picked.map((s) => String(s.cohort || "").trim()).filter(Boolean))];
    setGroupName(
      macro && placeShort
        ? `${placeShort} · ${macro.persona}`
        : macro
          ? `${macro.persona} group`
          : placeShort
            ? `${placeShort} group`
            : cohorts.length === 1
              ? `${cohorts[0]} group`
              : "Profiling group",
    );
    setNamingOpen(true);
  }

  async function saveProfilingGroup() {
    const picked = selectedStudents;
    const name = groupName.trim();
    if (!name) {
      toast.error("Give this group a name");
      return;
    }
    const err = groupSaveError(picked);
    if (err) {
      toast.error(err);
      return;
    }
    const macroKey = sharedMacroKey(picked, drafts) || "";
    setSavingGroup(true);
    try {
      const existing = await base44.entities.ProfilingGroup.list({ sort: "-created_date", limit: 200 });
      const groupRef = nextRef("EKH-PRF", existing, "group_ref");
      const schools = distinctLocations(picked, "school");
      const groupDistricts = distinctLocations(picked, "district");
      const groupBlocks = distinctLocations(picked, "block");
      const cohorts = [...new Set(picked.map((s) => String(s.cohort || "").trim()).filter(Boolean))];
      const counsellorEmail = String(assignToCounsellor?.email || user?.email || "")
        .trim()
        .toLowerCase();
      const counsellorName =
        assignToCounsellor?.name || user?.full_name || "Career counsellor";
      const group = await base44.entities.ProfilingGroup.create({
        group_ref: groupRef,
        name,
        macro_profile_key: macroKey,
        member_refs: picked.map((s) => s.student_ref || s.id),
        member_count: picked.length,
        district: groupDistricts.length === 1 ? groupDistricts[0] : "",
        block: groupBlocks.length === 1 ? groupBlocks[0] : "",
        institution: schools.length === 1 ? schools[0] : "",
        cohort: cohorts.length === 1 ? cohorts[0] : "",
        counsellor_email: counsellorEmail,
        counsellor_name: counsellorName,
        created_by_role: createdByRole || (assignToCounsellor ? "admin" : "counsellor"),
        macro_assigned: Boolean(autoAssignMacro),
        status: "active",
      });
      if (autoAssignMacro && group?.id) {
        const domain =
          MACRO_PROFILE_BY_KEY[macroKey as MacroProfileKey]?.label || macroKey || name || "Macro Mentorship";
        if (!counsellorEmail) {
          toast.error("Counsellor email missing — Request was not created");
        } else {
          await base44.entities.MacroMentorshipSession.create({
            group_id: group.id,
            group_name: group.name || name,
            group_ref: group.group_ref || groupRef,
            member_refs: group.member_refs || picked.map((s) => s.student_ref || s.id),
            domain,
            session_date: "",
            status: "request",
            notes_by_ref: {},
            counsellor_email: counsellorEmail,
            counsellor_name: counsellorName,
            created_by_email: String(user?.email || "")
              .trim()
              .toLowerCase(),
          });
          // Session row is the counsellor-visible source of truth — flush after create.
          persistMockStore(getMockStore());
        }
      }
      toast.success(
        autoAssignMacro
          ? `Saved “${name}” — assigned as Request`
          : `Saved “${name}”`,
      );
      setNamingOpen(false);
      setSelected([]);
      setGroupName("");
      onGroupSaved?.();
    } catch (err: any) {
      toast.error(err?.message || "Could not save profiling group");
    } finally {
      setSavingGroup(false);
    }
  }

  if (loading) return <Loading label="Loading assessed students…" />;

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-border/80 bg-card px-2.5 py-2">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Filters</p>
          <p className="text-[10.5px] tabular-nums text-muted-foreground">
            {rows.length} of {assessed.length} · {selected.length} selected
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={macroFilter}
            onChange={(e) => setMacroFilter(e.target.value as MacroProfileKey | "")}
            className={`${compactSelect} sm:w-[160px]`}
            aria-label="Macro profile"
          >
            <option value="">All macros</option>
            {MACRO_PROFILES.map((m) => (
              <option key={m.key} value={m.key}>
                Macro {m.number} · {m.label}
              </option>
            ))}
          </select>
          <select
            value={cohort}
            onChange={(e) => setCohort(e.target.value)}
            className={`${compactSelect} sm:w-[130px]`}
            aria-label="Cohort"
          >
            <option value="">All cohorts</option>
            {COHORTS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className={`${compactSelect} sm:w-[140px]`}
            aria-label="District"
          >
            <option value="">All districts</option>
            {districts.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={block}
            onChange={(e) => setBlock(e.target.value)}
            className={`${compactSelect} sm:w-[130px]`}
            aria-label="Block"
          >
            <option value="">All blocks</option>
            {blocks.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            className={`${compactSelect} sm:w-[170px]`}
            aria-label="Institution"
          >
            <option value="">All institutions</option>
            {institutions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name or ref"
            className={`${compactInput} sm:max-w-[150px]`}
            aria-label="Search"
          />
          <button
            type="button"
            onClick={() => {
              setMacroFilter("");
              setCohort("");
              setDistrict("");
              setBlock("");
              setInstitution("");
              setSearch("");
            }}
            className="ml-auto h-7 rounded-md px-1.5 text-[10.5px] text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="avenues-grid-kpi-dense">
        {MACRO_PROFILES.map((macro) => {
          const active = macroFilter === macro.key;
          return (
            <button
              key={macro.key}
              type="button"
              onClick={() => setMacroFilter(active ? "" : macro.key)}
              aria-pressed={active}
              className={cn(
                "h-full w-full rounded-xl text-left transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                active && "ring-2 ring-primary/35",
              )}
            >
              <KpiFigure
                tone={MACRO_KPI_TONES[macro.key]}
                label={`Macro ${macro.number}`}
                value={counts[macro.key]}
                hint={macro.label}
                size="lg"
                className={cn("h-full", active && "border-primary/45")}
              />
            </button>
          );
        })}
      </div>
      <PageRoleSummary>
        Macro profiling — filter by profile type, confirm or update each student’s macro, save notes, and select students for a group session.
      </PageRoleSummary>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-secondary/25 px-3 py-2">
          <p className="text-[12px] font-semibold tracking-tight">{rows.length} students</p>
          <div className="flex flex-wrap gap-1.5">
            <Btn variant="outline" onClick={toggleAllVisible} className="h-7 px-2 text-[11px]">
              {rows.every((r) => selected.includes(r.student.id)) && rows.length ? "Clear" : "Select visible"}
            </Btn>
            <Btn
              onClick={openSaveGroup}
              disabled={selected.length < 2 || Boolean(groupBlockReason)}
              className="h-7 px-2 text-[11px]"
            >
              <Save className="mr-1 h-3.5 w-3.5" />
              Save group ({selected.length})
            </Btn>
          </div>
        </div>

        {groupBlockReason ? (
          <div className="border-b border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
            {groupBlockReason}
          </div>
        ) : null}

        {rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-[12px] text-muted-foreground">No students match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-secondary/30">
                  <th className="w-10 px-2.5 py-1.5" />
                  <th className="px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Student
                  </th>
                  <th className="px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Cluster
                  </th>
                  <th className="px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Macro
                  </th>
                  <th className="px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Notes
                  </th>
                  <th className="px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Save
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {rows.map(({ student, topKey, suggested, draft, notes, confirmed }) => {
                  const clusterLabel = topKey
                    ? CAREER_CLUSTER_BY_KEY[topKey as CareerClusterKey]?.label || topKey
                    : "—";
                  const dirtyMacro = Boolean(draft && draft !== student.macro_profile_key);
                  const dirtyNotes = notes.trim() !== String(student.macro_profile_notes || "").trim();
                  const dirty = dirtyMacro || dirtyNotes || (draft && !confirmed);
                  return (
                    <tr key={student.id} className="align-top hover:bg-secondary/20">
                      <td className="px-2.5 py-2">
                        <input
                          type="checkbox"
                          checked={selected.includes(student.id)}
                          onChange={() => toggle(student.id)}
                          aria-label={`Select ${student.full_name}`}
                          className="h-3.5 w-3.5 rounded border-border"
                        />
                      </td>
                      <td className="px-2.5 py-2">
                        <Link
                          to="/counsellor/students/$studentRef"
                          params={{ studentRef: student.student_ref || student.id }}
                          className="text-[12px] font-medium hover:text-primary"
                        >
                          {student.full_name}
                        </Link>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          {student.student_ref} · {cohortShort(student.cohort)}
                          {student.district ? ` · ${student.district}` : ""}
                          {student.block ? ` · ${student.block}` : ""}
                        </p>
                        <p className="truncate text-[10px] text-muted-foreground">{student.school || "—"}</p>
                      </td>
                      <td className="px-2.5 py-2">
                        <p className="max-w-[140px] truncate text-[11px]">{clusterLabel}</p>
                        {suggested && (
                          <p className="mt-0.5 text-[10px] text-muted-foreground">Suggest · {suggested.label}</p>
                        )}
                      </td>
                      <td className="px-2.5 py-2">
                        <select
                          value={draft || ""}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [student.id]: e.target.value as MacroProfileKey,
                            }))
                          }
                          className={compactSelect}
                          aria-label={`Macro for ${student.full_name}`}
                        >
                          <option value="" disabled>
                            Choose macro
                          </option>
                          {MACRO_PROFILES.map((m) => (
                            <option key={m.key} value={m.key}>
                              {m.number}. {m.label}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {confirmed ? (
                            <Chip tone="positive" className="px-1.5 py-0 text-[9.5px]">
                              Confirmed
                            </Chip>
                          ) : (
                            <Chip tone="caution" className="px-1.5 py-0 text-[9.5px]">
                              Pending
                            </Chip>
                          )}
                        </p>
                      </td>
                      <td className="px-2.5 py-2">
                        <textarea
                          value={notes}
                          onChange={(e) =>
                            setNotesDrafts((prev) => ({
                              ...prev,
                              [student.id]: e.target.value,
                            }))
                          }
                          rows={2}
                          placeholder="Why this macro…"
                          className="min-h-[52px] w-full min-w-[160px] rounded-md border border-input/90 bg-card px-2 py-1.5 text-[11px] leading-snug focus:outline-none focus:ring-1 focus:ring-ring/30"
                          aria-label={`Notes for ${student.full_name}`}
                        />
                      </td>
                      <td className="px-2.5 py-2">
                        <div className="flex flex-col gap-1">
                          {suggested && !confirmed && (
                            <Btn
                              variant="outline"
                              onClick={() => acceptSuggested(student, notes)}
                              disabled={savingId === student.id}
                              className="h-7 px-2 text-[11px]"
                            >
                              <CheckCircle2 className="mr-1 h-3 w-3" />
                              Accept
                            </Btn>
                          )}
                          <Btn
                            onClick={() => draft && saveMacro(student, draft, notes)}
                            disabled={!draft || savingId === student.id || !dirty}
                            className="h-7 px-2 text-[11px]"
                          >
                            {savingId === student.id ? "Saving…" : "Save"}
                          </Btn>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {namingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-4 shadow-lg">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold">
              <Users className="h-4 w-4 text-primary" />
              Name profiling group
            </p>
            <label className="mt-3 block">
              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Group name
              </span>
              <input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className={inputCls}
                autoFocus
              />
            </label>
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              <Btn variant="outline" onClick={() => setNamingOpen(false)} disabled={savingGroup}>
                Cancel
              </Btn>
              <Btn onClick={() => void saveProfilingGroup()} disabled={savingGroup || !groupName.trim()}>
                {savingGroup ? "Saving…" : autoAssignMacro ? "Save & assign" : "Save group"}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
