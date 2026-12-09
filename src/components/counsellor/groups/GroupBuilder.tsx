import { useEffect, useMemo, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useSync } from "@/components/counsellor/SyncStatus";
import { CriteriaPanel } from "@/components/counsellor/groups/CriteriaPanel";
import { MatchTable } from "@/components/counsellor/groups/MatchTable";
import { SessionForm } from "@/components/counsellor/groups/SessionForm";
import { Btn, Chip, EmptyRow, Panel, Segmented } from "@/components/counsellor/ui";
import { buildAssessmentIndex, profileFor } from "@/lib/assessmentFilters";
import { addDaysISO, cohortObjective, cohortShort, fmtDate, journeyIndex, nextRef, scopedStudents } from "@/lib/counsellor";
import { appendCounsellorAudit, notifyStudentFromPortal } from "@/lib/demoStoreOps";
import {
  MACRO_PROFILE_BY_KEY,
  type MacroProfileKey,
  effectiveMacroOf,
} from "@/lib/macroProfiling";
import { cn } from "@/lib/utils";

// One screen: pick students by location/macro or from a saved profiling group,
// then schedule the session. There is no step-by-step wizard.
export function GroupBuilder({
  user,
  students,
  groups,
  assessments,
  profilingGroups = [],
  onDone,
  initialMemberRefs = [],
  initialMacro = "",
  initialPath = "filters",
  initialProfilingGroupId = "",
}: {
  user: any;
  students: any[];
  groups: any[];
  assessments: any[];
  profilingGroups?: any[];
  onDone: (group: any, error?: any) => void;
  initialMemberRefs?: string[];
  initialMacro?: string;
  initialPath?: "filters" | "profiling";
  initialProfilingGroupId?: string;
}) {
  const { online, saveDraft } = useSync();
  const macroDef = initialMacro ? MACRO_PROFILE_BY_KEY[initialMacro as MacroProfileKey] : null;
  const [path, setPath] = useState<"filters" | "profiling">(initialPath);
  const [cohort, setCohort] = useState("ix_x");
  const [district, setDistrict] = useState("");
  const [block, setBlock] = useState("");
  const [institution, setInstitution] = useState("");
  const [macro, setMacro] = useState(initialMacro || "");
  const [memberRefs, setMemberRefs] = useState<string[]>(initialMemberRefs);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [profilingGroupId, setProfilingGroupId] = useState(initialProfilingGroupId);
  const [form, setForm] = useState({
    name: "",
    theme: macroDef ? `Macro · ${macroDef.shortLabel}` : "",
    purpose: macroDef ? `Group counselling for ${macroDef.shortLabel} (${macroDef.label}) students` : "",
    objective: cohortObjective("ix_x"),
    date: addDaysISO(7),
    start: "10:00",
    end: "11:30",
    mode: "",
    venue: "",
  });

  const caseload = useMemo(() => scopedStudents(students, user), [students, user]);
  const index = useMemo(() => buildAssessmentIndex(assessments), [assessments]);

  const visibleProfilingGroups = useMemo(
    () =>
      profilingGroups.filter(
        (group) =>
          group.status !== "archived" &&
          (!user?.email || !group.counsellor_email || group.counsellor_email === user.email || user?.role === "admin"),
      ),
    [profilingGroups, user],
  );

  const seededProfilingRef = useRef(false);
  useEffect(() => {
    if (seededProfilingRef.current || !initialProfilingGroupId || !visibleProfilingGroups.length) return;
    const group = visibleProfilingGroups.find((item) => item.id === initialProfilingGroupId);
    if (!group) return;
    seededProfilingRef.current = true;
    setProfilingGroupId(group.id);
    setMemberRefs(group.member_refs || []);
    if (group.cohort) setCohort(group.cohort);
    if (group.macro_profile_key) setMacro(group.macro_profile_key);
    if (group.district) setDistrict(group.district);
    if (group.block) setBlock(group.block);
    if (group.institution) setInstitution(group.institution);
    const def = MACRO_PROFILE_BY_KEY[group.macro_profile_key as MacroProfileKey];
    setForm((prev) => ({
      ...prev,
      name: group.name || prev.name,
      theme: def ? `Macro · ${def.shortLabel}` : prev.theme,
      purpose: def
        ? `Group counselling for ${def.shortLabel} (${def.label}) — from profiling group “${group.name}”`
        : prev.purpose,
      objective: group.cohort ? cohortObjective(group.cohort) : prev.objective,
    }));
  }, [initialProfilingGroupId, visibleProfilingGroups]);

  const cohortStudents = useMemo(() => caseload.filter((student) => student.cohort === cohort), [caseload, cohort]);
  const eligibleCohortStudents = useMemo(
    () =>
      cohortStudents.filter(
        (student) => student.registration_status === "verified" && profileFor(student, index).assessed,
      ),
    [cohortStudents, index],
  );
  const excludedCount = cohortStudents.length - eligibleCohortStudents.length;

  const districts = useMemo(
    () => [...new Set(eligibleCohortStudents.map((student) => student.district).filter(Boolean))].sort(),
    [eligibleCohortStudents],
  );
  const blocks = useMemo(
    () =>
      [
        ...new Set(
          eligibleCohortStudents
            .filter((student) => !district || student.district === district)
            .map((student) => student.block)
            .filter(Boolean),
        ),
      ].sort(),
    [eligibleCohortStudents, district],
  );
  const institutions = useMemo(
    () =>
      [
        ...new Set(
          eligibleCohortStudents
            .filter((student) => (!district || student.district === district) && (!block || student.block === block))
            .map((student) => student.institution || student.school)
            .filter(Boolean),
        ),
      ].sort(),
    [eligibleCohortStudents, district, block],
  );

  const matched = useMemo(
    () =>
      eligibleCohortStudents.filter(
        (student) =>
          (!district || student.district === district) &&
          (!block || student.block === block) &&
          (!institution || (student.institution || student.school) === institution) &&
          (!macro || effectiveMacroOf(student)?.key === macro),
      ),
    [eligibleCohortStudents, district, block, institution, macro],
  );

  const profiles = useMemo(
    () => new Map(matched.map((student) => [student.id, profileFor(student, index)])),
    [matched, index],
  );

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return matched;
    return matched.filter((student) => `${student.full_name} ${student.student_ref || ""}`.toLowerCase().includes(term));
  }, [matched, search]);

  const selectedStudents = useMemo(
    () => caseload.filter((student) => memberRefs.includes(student.student_ref || student.id)),
    [caseload, memberRefs],
  );

  /** STRICT geo: same institution, or (if institutions differ) same district. Macro/profile is optional. */
  const geoCheck = useMemo(() => {
    if (selectedStudents.length === 0) return { ok: true, sameInstitution: true, district: "", institution: "" };
    const schools = [...new Set(selectedStudents.map((s) => String(s.school || s.institution || "").trim()).filter(Boolean))];
    const districts = [...new Set(selectedStudents.map((s) => String(s.district || "").trim()).filter(Boolean))];
    const sameInstitution = schools.length <= 1;
    const sameDistrict = districts.length === 1;
    const ok = sameInstitution || sameDistrict;
    return {
      ok,
      sameInstitution,
      sameDistrict,
      schools,
      districts,
      institution: schools[0] || institution || "",
      district: districts[0] || district || "",
    };
  }, [selectedStudents, institution, district]);

  const groupInstitution = institution || geoCheck.institution || selectedStudents[0]?.institution || selectedStudents[0]?.school || "";
  const context = useMemo(() => {
    const sample = selectedStudents[0] || matched[0];
    return {
      institution: sample?.institution || sample?.school || institution || "",
      district: sample?.district || district || "",
      block: sample?.block || block || "",
      students: matched.length,
    };
  }, [selectedStudents, matched, institution, district, block]);

  const autoTheme = macro ? MACRO_PROFILE_BY_KEY[macro as MacroProfileKey]?.shortLabel || "" : "";

  const warnings = useMemo(() => {
    const list = [];
    if (selectedStudents.length === 0) {
      list.push({ key: "empty", tone: "critical", text: "Select at least one matching student before saving." });
    }
    if (selectedStudents.length > 0 && !geoCheck.ok) {
      list.push({
        key: "geo",
        tone: "critical",
        text:
          "Cannot save: selected students must share the same institution, or (if institutions differ) the same district. Macro/profile matching is optional and does not replace this rule.",
      });
    }
    if (path === "filters") {
      const matchedIds = new Set(matched.map((student) => student.id));
      const stale = selectedStudents.filter((student) => !matchedIds.has(student.id));
      if (stale.length) {
        list.push({
          key: "stale",
          tone: "caution",
          text: `${stale.length} selected student(s) no longer match the current filters or institution.`,
        });
      }
    }
    const incomplete = selectedStudents.filter((student) => !profileFor(student, index).assessed);
    if (incomplete.length) {
      list.push({
        key: "assessment",
        tone: "critical",
        text: `${incomplete.length} selected student(s) have not completed M&E verification and psychometric assessment.`,
      });
    }
    if (excludedCount > 0 && path === "filters") {
      list.push({
        key: "excluded",
        tone: "info",
        text: `${excludedCount} student(s) in this cohort are excluded until M&E verification and psychometric assessment are completed.`,
      });
    }
    const overlapping = groups.filter(
      (group) =>
        ["draft", "planned", "scheduled"].includes(group.status) &&
        (group.member_refs || []).some((ref) => memberRefs.includes(ref)),
    );
    if (overlapping.length) {
      list.push({
        key: "overlap",
        tone: "critical",
        text: `${overlapping.length} selected student(s) already belong to another planned group (${overlapping
          .map((group) => group.name)
          .join(", ")}).`,
      });
    }
    if (!form.mode) {
      list.push({
        key: "mode",
        tone: "caution",
        text: "Choose whether this session is online or offline.",
      });
    } else if (form.mode === "in_person" && !form.venue.trim()) {
      list.push({
        key: "venue",
        tone: "caution",
        text: "Offline sessions need a venue before you can confirm.",
      });
    }
    return list;
  }, [selectedStudents, matched, index, groups, memberRefs, excludedCount, path, form.mode, form.venue, geoCheck.ok]);

  const groupRef = useMemo(() => nextRef("EKH-GRP", groups, "group_ref"), [groups]);
  const ready = Boolean(
    groupInstitution &&
      memberRefs.length > 0 &&
      geoCheck.ok &&
      form.date &&
      form.start &&
      form.end &&
      form.mode &&
      (form.mode === "online" || form.venue.trim()),
  );

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function changeCohort(next) {
    setCohort(next);
    setInstitution("");
    setDistrict("");
    setBlock("");
    setMemberRefs([]);
    setField("objective", cohortObjective(next));
  }

  function changeDistrict(next) {
    setDistrict(next);
    setBlock("");
    setInstitution("");
    setMemberRefs([]);
  }

  function changeBlock(next) {
    setBlock(next);
    setInstitution("");
    setMemberRefs([]);
  }

  function changeInstitution(next) {
    setInstitution(next);
    setMemberRefs([]);
  }

  function changeMacro(next) {
    setMacro(next);
    setMemberRefs([]);
    const def = next ? MACRO_PROFILE_BY_KEY[next as MacroProfileKey] : null;
    if (def) {
      setForm((prev) => ({
        ...prev,
        theme: prev.theme || `Macro · ${def.shortLabel}`,
        purpose: prev.purpose || `Group counselling for ${def.shortLabel} (${def.label}) students`,
      }));
    }
  }

  function toggleMember(student) {
    const ref = student.student_ref || student.id;
    const adding = !memberRefs.includes(ref);
    if (adding && !institution && (student.institution || student.school)) {
      setInstitution(student.institution || student.school);
    }
    setMemberRefs((prev) => (prev.includes(ref) ? prev.filter((item) => item !== ref) : [...prev, ref]));
  }

  function applyProfilingGroup(group) {
    if (!group) return;
    setProfilingGroupId(group.id);
    const refs = group.member_refs || [];
    setMemberRefs(refs);
    if (group.cohort) setCohort(group.cohort);
    if (group.macro_profile_key) setMacro(group.macro_profile_key);
    if (group.district) setDistrict(group.district);
    if (group.block) setBlock(group.block);
    if (group.institution) setInstitution(group.institution);
    const def = MACRO_PROFILE_BY_KEY[group.macro_profile_key as MacroProfileKey];
    setForm((prev) => ({
      ...prev,
      name: group.name || prev.name,
      theme: def ? `Macro · ${def.shortLabel}` : prev.theme,
      purpose: def
        ? `Group counselling for ${def.shortLabel} (${def.label}) — from profiling group “${group.name}”`
        : prev.purpose,
      objective: group.cohort ? cohortObjective(group.cohort) : prev.objective,
    }));
  }

  async function submit(status) {
    if (!geoCheck.ok) {
      setSaving(false);
      onDone(null, new Error("Selected students must share the same institution or the same district."));
      return;
    }
    setSaving(true);
    const theme = form.theme.trim() || autoTheme || "Shared assessment profile";
    const crossInstitution = !geoCheck.sameInstitution && geoCheck.ok;
    const payload = {
      group_ref: groupRef,
      name: form.name.trim() || `${theme} · ${groupInstitution}`,
      profile_theme: theme,
      purpose: form.purpose,
      institution: groupInstitution,
      district: geoCheck.district || context.district,
      block: context.block,
      cohort,
      class_range: [...new Set(selectedStudents.map((student) => student.grade).filter(Boolean))].join(", "),
      member_refs: memberRefs,
      member_count: memberRefs.length,
      scheduled_date: form.date,
      start_time: form.start,
      end_time: form.end,
      venue: form.mode === "online" ? form.venue.trim() || "Online" : form.venue.trim(),
      mode: form.mode === "online" ? "online" : "in_person",
      objective: form.objective || cohortObjective(cohort),
      status,
      documentation_status: "pending",
      counsellor_email: user?.email || "",
      counsellor_name: user?.full_name || "Career counsellor",
      attendance_rate: 0,
      present_refs: [],
      absent_refs: [],
      excused_refs: [],
      cross_institution: crossInstitution,
      cross_institution_reason: crossInstitution
        ? "Members from different institutions in the same district"
        : "",
      profiling_group_id: profilingGroupId || "",
      macro_profile_key: macro || "",
      career_cluster_key: "",
    };

    try {
      const created = await base44.entities.CounsellingGroup.create(payload);
      await Promise.all(
        selectedStudents.map(async (student) => {
          const ref = student.student_ref || student.id;
          await base44.entities.Student.update(student.id, {
            group_status: "assigned",
            ...(student.counsellor_email ? {} : { counsellor_email: user?.email || "", counsellor_name: user?.full_name || "Career counsellor" }),
            journey_stage:
              journeyIndex(student.journey_stage) < journeyIndex("group_assigned")
                ? "group_assigned"
                : student.journey_stage,
          });
          await base44.entities.GroupParticipant.create({
            group_ref: groupRef,
            student_ref: ref,
            student_name: student.full_name,
            institution: student.institution || student.school || payload.institution,
            class_year: student.grade,
            attendance: "not_confirmed",
          });
          notifyStudentFromPortal(
            ref,
            `Group Counselling Scheduled (${groupRef})`,
            `${payload.name} on ${payload.scheduled_date} at ${payload.start_time} (${payload.venue || "Institution campus"}).`,
            "counselling",
          );
        }),
      );
      appendCounsellorAudit(
        user?.full_name || "Career Counsellor",
        "Created counselling group",
        `${groupRef} (${payload.name})`,
        `${memberRefs.length} verified & assessed student(s) grouped · Status: ${status}`,
        { district: payload.district, institution: payload.institution, status },
      );
      onDone(created);
    } catch (error) {
      saveDraft(`group-${groupRef}`, `Group session ${groupRef}`, payload, async (draft) => {
        await base44.entities.CounsellingGroup.create(draft);
      });
      setSaving(false);
      onDone(null, error);
    }
  }

  const sessionColumn = (
    <div className="min-w-0">
      <SessionForm
        form={form}
        setField={setField}
        groupRef={groupRef}
        selectedCount={memberRefs.length}
        warnings={warnings}
        onSubmit={submit}
        saving={saving}
        ready={ready}
        online={online}
      />
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          options={[
            { key: "filters", label: "Create by filters" },
            { key: "profiling", label: "From profiling groups", count: visibleProfilingGroups.length },
          ]}
          value={path}
          onChange={(key) => setPath(key as "filters" | "profiling")}
        />
        <p className="text-[11px] text-muted-foreground">
          {path === "filters"
            ? "Filter by location and macro, tick students, then fill the session record."
            : "Pick a saved profiling group, then fill the session record."}
        </p>
      </div>

      {path === "filters" ? (
        <>
          <CriteriaPanel
            cohort={cohort}
            onCohort={changeCohort}
            district={district}
            onDistrict={changeDistrict}
            districts={districts}
            block={block}
            onBlock={changeBlock}
            blocks={blocks}
            institutions={institutions}
            institution={institution}
            onInstitution={changeInstitution}
            macro={macro}
            onMacro={changeMacro}
            context={context}
          />

          <div className="grid items-start gap-5 lg:grid-cols-2">
            <MatchTable
              students={visible}
              profiles={profiles}
              memberRefs={memberRefs}
              onToggle={toggleMember}
              onSelectAll={() => setMemberRefs(visible.map((student) => student.student_ref || student.id))}
              onClear={() => setMemberRefs([])}
              search={search}
              onSearch={setSearch}
              institution={institution}
            />
            {sessionColumn}
          </div>
        </>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <Panel
            eyebrow="Profiling groups"
            title="Choose a saved group"
            description="These are groups you named on Profiling. Selecting one loads the students into the session form."
            action={<Chip tone="neutral">{visibleProfilingGroups.length} available</Chip>}
          >
            {visibleProfilingGroups.length === 0 ? (
              <EmptyRow
                title="No profiling groups yet"
                description="Open Profiling, confirm macros, save a named group, then return here to schedule the session."
                action={
                  <Btn variant="outline" onClick={() => setPath("filters")}>
                    Use filters instead
                  </Btn>
                }
              />
            ) : (
              <ul className="divide-y divide-border/70 rounded-xl border border-border">
                {visibleProfilingGroups.map((group) => {
                  const def = MACRO_PROFILE_BY_KEY[group.macro_profile_key as MacroProfileKey];
                  const selected = profilingGroupId === group.id;
                  return (
                    <li key={group.id}>
                      <button
                        type="button"
                        onClick={() => applyProfilingGroup(group)}
                        className={cn(
                          "flex w-full flex-wrap items-start justify-between gap-3 px-3 py-3 text-left transition-colors",
                          selected ? "bg-primary/8 ring-1 ring-inset ring-primary/25" : "hover:bg-secondary/40",
                        )}
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-foreground">{group.name}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {def ? `${def.shortLabel} — ${def.label}` : "Macro not set"} ·{" "}
                            {(group.member_refs || []).length} students
                            {group.institution ? ` · ${group.institution}` : ""}
                            {group.cohort ? ` · ${cohortShort(group.cohort)}` : ""}
                          </p>
                          <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                            Saved {fmtDate(group.created_date)}
                          </p>
                        </div>
                        {selected ? <Chip tone="positive">Selected</Chip> : <Chip tone="neutral">Use for session</Chip>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
          {sessionColumn}
        </div>
      )}
    </div>
  );
}
