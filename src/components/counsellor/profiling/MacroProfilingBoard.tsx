"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { CheckCircle2, Layers3, Save, Users } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Loading } from "@/components/common/Loading";
import { Btn, Chip, Panel, inputCls, selectCls } from "@/components/counsellor/ui";
import { COHORTS, cohortShort, nextRef, scopedStudents } from "@/lib/counsellor";
import {
  CAREER_CLUSTER_BY_KEY,
  type CareerClusterKey,
} from "@/lib/careerReport";
import {
  MACRO_PROFILES,
  type MacroProfileKey,
  effectiveMacroOf,
  isMacroConfirmed,
  studentIsAssessed,
  suggestedMacroOf,
  topClusterKeyOf,
} from "@/lib/macroProfiling";
import { cn } from "@/lib/utils";

type Props = {
  user: any;
  students: any[];
  loading?: boolean;
  onChanged?: () => void;
  onGroupSaved?: () => void;
};

/** Distinct non-empty values among selected students for a location field. */
function distinctLocations(students: any[], field: "district" | "block" | "school") {
  return [...new Set(students.map((s) => String(s[field] || "").trim()).filter(Boolean))];
}

/**
 * Group formation must stay geographically coherent: same macro alone is not enough.
 * Returns an error message when district / block / institution disagree across the selection.
 */
function geographyGroupError(picked: any[]) {
  const districts = distinctLocations(picked, "district");
  const blocks = distinctLocations(picked, "block");
  const schools = distinctLocations(picked, "school");
  if (districts.length > 1) {
    return "Selected students span more than one district — filter by district (or pick one location) before grouping";
  }
  if (blocks.length > 1) {
    return "Selected students span more than one block — filter by block (or pick one location) before grouping";
  }
  if (schools.length > 1) {
    return "Selected students span more than one institution — filter by institution (or pick one school) before grouping";
  }
  return null;
}

export function MacroProfilingBoard({ user, students, loading, onChanged, onGroupSaved }: Props) {
  const [macroFilter, setMacroFilter] = useState<MacroProfileKey | "">("");
  const [cohort, setCohort] = useState("");
  const [district, setDistrict] = useState("");
  const [block, setBlock] = useState("");
  const [institution, setInstitution] = useState("");
  const [onlyUnconfirmed, setOnlyUnconfirmed] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Record<string, MacroProfileKey>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState("");
  const [namingOpen, setNamingOpen] = useState(false);
  const [savingGroup, setSavingGroup] = useState(false);

  const caseload = useMemo(() => scopedStudents(students, user), [students, user]);
  const assessed = useMemo(() => caseload.filter(studentIsAssessed), [caseload]);

  const districts = useMemo(
    () => [...new Set(assessed.map((s) => String(s.district || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [assessed],
  );

  const blocks = useMemo(
    () =>
      [
        ...new Set(
          assessed
            .filter((s) => !district || s.district === district)
            .map((s) => String(s.block || "").trim())
            .filter(Boolean),
        ),
      ].sort((a, b) => a.localeCompare(b)),
    [assessed, district],
  );

  const institutions = useMemo(
    () =>
      [
        ...new Set(
          assessed
            .filter((s) => (!district || s.district === district) && (!block || s.block === block))
            .map((s) => String(s.school || "").trim())
            .filter(Boolean),
        ),
      ].sort((a, b) => a.localeCompare(b)),
    [assessed, district, block],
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
        return { student, topKey, suggested, effective, draft, confirmed: isMacroConfirmed(student) };
      })
      .filter((row) => {
        if (macroFilter && row.effective?.key !== macroFilter && row.draft !== macroFilter) return false;
        if (cohort && row.student.cohort !== cohort) return false;
        if (district && row.student.district !== district) return false;
        if (block && row.student.block !== block) return false;
        if (institution && row.student.school !== institution) return false;
        if (onlyUnconfirmed && row.confirmed) return false;
        if (!term) return true;
        const hay =
          `${row.student.full_name} ${row.student.student_ref || ""} ${row.student.district || ""} ${row.student.block || ""} ${row.student.school || ""} ${row.effective?.shortLabel || ""}`.toLowerCase();
        return hay.includes(term);
      });
  }, [assessed, block, cohort, district, drafts, institution, macroFilter, onlyUnconfirmed, search]);

  function setDistrictFilter(value: string) {
    setDistrict(value);
    setBlock("");
    setInstitution("");
  }

  function setBlockFilter(value: string) {
    setBlock(value);
    setInstitution("");
  }

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleAllVisible() {
    const ids = rows.map((r) => r.student.id);
    const allOn = ids.length > 0 && ids.every((id) => selected.includes(id));
    setSelected(allOn ? selected.filter((id) => !ids.includes(id)) : [...new Set([...selected, ...ids])]);
  }

  async function saveMacro(student: any, macroKey: MacroProfileKey) {
    setSavingId(student.id);
    try {
      await base44.entities.Student.update(student.id, {
        macro_profile_key: macroKey,
        macro_profile_source: "counsellor",
        macro_profile_set_at: new Date().toISOString(),
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[student.id];
        return next;
      });
      toast.success(`Profile saved for ${student.full_name}`);
      onChanged?.();
    } catch (err: any) {
      toast.error(err?.message || "Could not save macro profile");
    } finally {
      setSavingId(null);
    }
  }

  function acceptSuggested(student: any) {
    const suggested = suggestedMacroOf(student);
    if (!suggested) {
      toast.error("No assessment cluster to map yet");
      return;
    }
    void saveMacro(student, suggested.key);
  }

  function openSaveGroup() {
    const picked = assessed.filter((s) => selected.includes(s.id));
    if (picked.length < 2) {
      toast.error("Select at least 2 students who share macro and location");
      return;
    }
    const macros = new Set(picked.map((s) => effectiveMacroOf(s)?.key || drafts[s.id]).filter(Boolean));
    if (macros.size !== 1) {
      toast.error("Selected students must share one macro profile — filter first, then select");
      return;
    }
    const geoError = geographyGroupError(picked);
    if (geoError) {
      toast.error(geoError);
      return;
    }
    const macroKey = [...macros][0] as MacroProfileKey;
    const macro = MACRO_PROFILES.find((m) => m.key === macroKey);
    const place =
      distinctLocations(picked, "school")[0] ||
      distinctLocations(picked, "block")[0] ||
      distinctLocations(picked, "district")[0] ||
      "";
    const placeShort = place ? place.replace(/ Higher Secondary School$/i, "").replace(/ Secondary School$/i, "") : "";
    setGroupName(
      macro
        ? placeShort
          ? `${placeShort} · ${macro.shortLabel}`
          : `${macro.shortLabel} group`
        : "Profiling group",
    );
    setNamingOpen(true);
  }

  async function saveProfilingGroup() {
    const picked = assessed.filter((s) => selected.includes(s.id));
    const macros = new Set(picked.map((s) => effectiveMacroOf(s)?.key || drafts[s.id]).filter(Boolean));
    const macroKey = [...macros][0] as MacroProfileKey;
    const name = groupName.trim();
    if (!name) {
      toast.error("Give this profiling group a name");
      return;
    }
    if (picked.length < 2 || macros.size !== 1) {
      toast.error("Selected students must share one macro profile");
      return;
    }
    const geoError = geographyGroupError(picked);
    if (geoError) {
      toast.error(geoError);
      return;
    }
    setSavingGroup(true);
    try {
      const existing = await base44.entities.ProfilingGroup.list({ sort: "-created_date", limit: 200 });
      const groupRef = nextRef("EKH-PRF", existing, "group_ref");
      const schools = distinctLocations(picked, "school");
      const groupDistricts = distinctLocations(picked, "district");
      const groupBlocks = distinctLocations(picked, "block");
      await base44.entities.ProfilingGroup.create({
        group_ref: groupRef,
        name,
        macro_profile_key: macroKey,
        member_refs: picked.map((s) => s.student_ref || s.id),
        member_count: picked.length,
        district: groupDistricts[0] || "",
        block: groupBlocks[0] || "",
        institution: schools[0] || "",
        cohort: picked[0]?.cohort || "",
        counsellor_email: user?.email || "",
        counsellor_name: user?.full_name || "Career counsellor",
        status: "active",
      });
      toast.success(`Saved profiling group “${name}”`);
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
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {MACRO_PROFILES.map((macro) => {
          const active = macroFilter === macro.key;
          return (
            <button
              key={macro.key}
              type="button"
              onClick={() => setMacroFilter(active ? "" : macro.key)}
              className={cn(
                "rounded-2xl border p-3 text-left transition-colors",
                active ? "border-primary bg-primary/8 ring-2 ring-primary/20" : "border-border bg-card hover:border-primary/30",
              )}
            >
              <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-primary">
                Macro {macro.number} · {macro.shortLabel}
              </p>
              <p className="mt-1 text-sm font-medium leading-snug text-foreground">{macro.label}</p>
              <p className="mt-2 text-base font-semibold tabular-nums text-foreground">{counts[macro.key]}</p>
              <p className="text-[11px] text-muted-foreground">students</p>
            </button>
          );
        })}
      </div>

      <Panel
        title="Profile assessed students"
        description="Confirm or change macro, then filter by district, block and institution (any combination, or All). Groups must share macro and location — not macro alone."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="neutral">{assessed.length} assessed</Chip>
            <Chip tone={selected.length ? "positive" : "neutral"}>{selected.length} selected</Chip>
          </div>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Macro profile
            </span>
            <select
              value={macroFilter}
              onChange={(e) => setMacroFilter(e.target.value as MacroProfileKey | "")}
              className={selectCls}
              aria-label="Macro profile"
            >
              <option value="">All macros</option>
              {MACRO_PROFILES.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.shortLabel} — {m.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Cohort
            </span>
            <select value={cohort} onChange={(e) => setCohort(e.target.value)} className={selectCls} aria-label="Cohort">
              <option value="">All cohorts</option>
              {COHORTS.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              District
            </span>
            <select
              value={district}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className={selectCls}
              aria-label="District"
            >
              <option value="">All districts</option>
              {districts.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Block
            </span>
            <select
              value={block}
              onChange={(e) => setBlockFilter(e.target.value)}
              className={selectCls}
              aria-label="Block"
            >
              <option value="">All blocks</option>
              {blocks.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Institution
            </span>
            <select
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className={selectCls}
              aria-label="Institution"
            >
              <option value="">All institutions</option>
              {institutions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Search
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, ref, place or school"
              className={selectCls}
              aria-label="Search"
            />
          </label>
          <label className="flex items-end gap-2 pb-2 sm:col-span-2">
            <input
              type="checkbox"
              checked={onlyUnconfirmed}
              onChange={(e) => setOnlyUnconfirmed(e.target.checked)}
              className="h-4 w-4 rounded border-border"
            />
            <span className="text-[13px] text-foreground">Only not yet confirmed</span>
          </label>
        </div>
      </Panel>

      <Panel
        title={`${rows.length} student${rows.length === 1 ? "" : "s"}`}
        description="Suggested macro comes from the top assessment cluster. Group only students who share the same macro and the same district, block and institution."
        action={
          <div className="flex flex-wrap gap-2">
            <Btn variant="outline" onClick={toggleAllVisible}>
              {rows.every((r) => selected.includes(r.student.id)) && rows.length ? "Clear selection" : "Select visible"}
            </Btn>
            <Btn onClick={openSaveGroup} disabled={selected.length < 2}>
              <Save className="mr-1.5 h-3.5 w-3.5" />
              Save as group ({selected.length})
            </Btn>
          </div>
        }
      >
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No assessed students match these filters. Complete assessments first, or clear a filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-secondary/40">
                  <th className="w-10 px-3 py-2" />
                  <th className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    Student
                  </th>
                  <th className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    Top cluster
                  </th>
                  <th className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    Suggested macro
                  </th>
                  <th className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    Confirm / change
                  </th>
                  <th className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {rows.map(({ student, topKey, suggested, draft, confirmed }) => {
                  const clusterLabel = topKey
                    ? CAREER_CLUSTER_BY_KEY[topKey as CareerClusterKey]?.label || topKey
                    : "—";
                  const dirty = draft && draft !== student.macro_profile_key;
                  return (
                    <tr key={student.id} className="hover:bg-secondary/30">
                      <td className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={selected.includes(student.id)}
                          onChange={() => toggle(student.id)}
                          aria-label={`Select ${student.full_name}`}
                          className="h-4 w-4 rounded border-border"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <Link
                          to="/counsellor/students/$studentRef"
                          params={{ studentRef: student.student_ref || student.id }}
                          className="text-[13px] font-medium text-foreground hover:text-primary"
                        >
                          {student.full_name}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {student.student_ref} · {cohortShort(student.cohort)}
                          {student.district ? ` · ${student.district}` : ""}
                          {student.block ? ` · ${student.block}` : ""}
                          {` · ${student.school || "—"}`}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="text-[13px] text-foreground">{clusterLabel}</p>
                      </td>
                      <td className="px-3 py-2.5">
                        {suggested ? (
                          <div>
                            <p className="text-[13px] font-medium text-foreground">{suggested.shortLabel}</p>
                            <p className="text-[11px] text-muted-foreground">{suggested.label}</p>
                          </div>
                        ) : (
                          <span className="text-[12px] text-muted-foreground">No mapping</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <select
                          value={draft || ""}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [student.id]: e.target.value as MacroProfileKey,
                            }))
                          }
                          className={selectCls}
                        >
                          <option value="" disabled>
                            Choose macro
                          </option>
                          {MACRO_PROFILES.map((m) => (
                            <option key={m.key} value={m.key}>
                              {m.shortLabel} — {m.label}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {confirmed ? "Confirmed" : "Not confirmed yet"}
                          {dirty ? " · edited" : ""}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {suggested && !confirmed && (
                            <Btn
                              variant="outline"
                              onClick={() => acceptSuggested(student)}
                              disabled={savingId === student.id}
                            >
                              <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                              Accept
                            </Btn>
                          )}
                          <Btn
                            onClick={() => draft && saveMacro(student, draft)}
                            disabled={!draft || savingId === student.id || (!dirty && confirmed)}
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
      </Panel>

      {namingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-lg">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Users className="h-4 w-4 text-primary" />
              Name this profiling group
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Members share one macro and the same district, block and institution. It appears under Groups for
              export or a counselling session.
            </p>
            <label className="mt-4 block">
              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Group name
              </span>
              <input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. Shillong Technology IX–X"
                className={inputCls}
                autoFocus
              />
            </label>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Btn variant="outline" onClick={() => setNamingOpen(false)} disabled={savingGroup}>
                Cancel
              </Btn>
              <Btn onClick={() => void saveProfilingGroup()} disabled={savingGroup || !groupName.trim()}>
                {savingGroup ? "Saving…" : "Save group"}
              </Btn>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          <Layers3 className="h-4 w-4 text-primary" /> How this works
        </p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] text-muted-foreground">
          <li>Student finishes assessment → top of 21 clusters is known.</li>
          <li>
            That cluster maps into one of 5 macros: Technology, Biology, Commerce, Psychology, Legal.
          </li>
          <li>You confirm or change the macro here.</li>
          <li>
            Filter by district, block and/or institution (or leave All), select students who share the same macro
            and location → save a named profiling group under Groups.
          </li>
          <li>From Groups or Group counselling, turn a profiling group into a session.</li>
        </ol>
      </div>
    </div>
  );
}
