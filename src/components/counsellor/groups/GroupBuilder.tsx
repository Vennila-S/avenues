import { useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useSync } from "@/components/counsellor/SyncStatus";
import { CriteriaPanel } from "@/components/counsellor/groups/CriteriaPanel";
import FilterPanel from "@/components/counsellor/groups/FilterPanel";
import { MatchTable } from "@/components/counsellor/groups/MatchTable";
import { SessionForm } from "@/components/counsellor/groups/SessionForm";
import {
  activeFilterCount,
  buildAssessmentIndex,
  buildOptions,
  matchesFilters,
  profileFor,
} from "@/lib/assessmentFilters";
import { addDaysISO, cohortObjective, journeyIndex, nextRef, scopedStudents } from "@/lib/counsellor";
import { appendCounsellorAudit, notifyStudentFromPortal } from "@/lib/demoStoreOps";

// One screen: pick the institution, set the assessment filters, tick the matching
// students and schedule the session. There is no step-by-step wizard.
export function GroupBuilder({ user, students, groups, assessments, onDone }) {
  const { online, saveDraft } = useSync();
  const [cohort, setCohort] = useState("ix_x");
  const [district, setDistrict] = useState("");
  const [block, setBlock] = useState("");
  const [institution, setInstitution] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [memberRefs, setMemberRefs] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    theme: "",
    purpose: "",
    objective: cohortObjective("ix_x"),
    date: addDaysISO(7),
    start: "10:00",
    end: "11:30",
    venue: "",
  });

  const caseload = useMemo(() => scopedStudents(students, user), [students, user]);
  const index = useMemo(() => buildAssessmentIndex(assessments), [assessments]);

  const cohortStudents = useMemo(() => caseload.filter((student) => student.cohort === cohort), [caseload, cohort]);
  // Only M&E-verified students who have completed an assessment are eligible
  // for profile-based group counselling.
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
            .map((student) => student.school)
            .filter(Boolean),
        ),
      ].sort(),
    [eligibleCohortStudents, district, block],
  );

  // Filter options describe the cohort/district/block in scope; matching is limited to the
  // single institution the group is being formed at.
  const scope = useMemo(
    () =>
      eligibleCohortStudents.filter(
        (student) =>
          (!district || student.district === district) && (!block || student.block === block),
      ),
    [eligibleCohortStudents, district, block],
  );
  // The list covers the whole cohort and block in scope, so a filter always shows
  // the students it matches. The institution narrows it once the group is under way.
  const candidates = useMemo(
    () => (institution ? scope.filter((student) => student.school === institution) : scope),
    [scope, institution],
  );
  const profiles = useMemo(
    () => new Map(candidates.map((student) => [student.id, profileFor(student, index)])),
    [candidates, index],
  );
  // Options and their counts describe exactly the students being filtered: each
  // menu is counted over the students the other applied filters allow.
  const dimensions = useMemo(
    () => buildOptions([...profiles.values()], cohort, filters),
    [profiles, cohort, filters],
  );
  const matched = useMemo(
    () => candidates.filter((student) => matchesFilters(profiles.get(student.id), filters)),
    [candidates, profiles, filters],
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
  // The group's institution is the one chosen above or, before that, the school of
  // the students already ticked.
  const groupInstitution = institution || selectedStudents[0]?.school || "";
  const context = useMemo(() => {
    const sample = selectedStudents[0] || candidates[0];
    return {
      institution: sample?.school || institution || "",
      district: sample?.district || district || "",
      block: sample?.block || block || "",
      students: matched.length,
    };
  }, [selectedStudents, candidates, matched, institution, district, block]);

  const activeCount = activeFilterCount(filters);
  const autoTheme = [filters.cluster, filters.personality].filter(Boolean).join(" · ");

  const warnings = useMemo(() => {
    const list = [];
    if (selectedStudents.length === 0) {
      list.push({ key: "empty", tone: "critical", text: "Select at least one matching student before saving." });
    }
    const matchedIds = new Set(matched.map((student) => student.id));
    const stale = selectedStudents.filter((student) => !matchedIds.has(student.id));
    if (stale.length) {
      list.push({
        key: "stale",
        tone: "caution",
        text: `${stale.length} selected student(s) no longer match the current filters or institution.`,
      });
    }
    const incomplete = selectedStudents.filter((student) => !profileFor(student, index).assessed);
    if (incomplete.length) {
      list.push({
        key: "assessment",
        tone: "critical",
        text: `${incomplete.length} selected student(s) have not completed M&E verification and psychometric assessment.`,
      });
    }
    if (excludedCount > 0) {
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
    return list;
  }, [selectedStudents, matched, index, groups, memberRefs, excludedCount]);

  const groupRef = useMemo(() => nextRef("EKH-GRP", groups, "group_ref"), [groups]);
  const ready = Boolean(
    groupInstitution && memberRefs.length > 0 && form.date && form.start && form.end && form.venue.trim(),
  );

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setFilter(key, value) {
    setFilters((prev) => {
      const next = { ...prev };
      if (value) next[key] = value;
      else delete next[key];
      return next;
    });
  }

  function changeCohort(next) {
    setCohort(next);
    setInstitution("");
    setDistrict("");
    setBlock("");
    setMemberRefs([]);
    setFilters({});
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

  function toggleMember(student) {
    const ref = student.student_ref || student.id;
    const adding = !memberRefs.includes(ref);
    // The first student ticked decides the institution, so the rest of the list
    // stays inside that school.
    if (adding && !institution && student.school) setInstitution(student.school);
    setMemberRefs((prev) => (prev.includes(ref) ? prev.filter((item) => item !== ref) : [...prev, ref]));
  }

  async function submit(status) {
    setSaving(true);
    const theme = form.theme.trim() || autoTheme || "Shared assessment profile";
    const payload = {
      group_ref: groupRef,
      name: form.name.trim() || `${theme} · ${groupInstitution}`,
      profile_theme: theme,
      purpose: form.purpose,
      institution: groupInstitution,
      district: context.district,
      block: context.block,
      cohort,
      class_range: [...new Set(selectedStudents.map((student) => student.grade).filter(Boolean))].join(", "),
      member_refs: memberRefs,
      member_count: memberRefs.length,
      scheduled_date: form.date,
      start_time: form.start,
      end_time: form.end,
      venue: form.venue,
      mode: "in_person",
      objective: form.objective || cohortObjective(cohort),
      status,
      documentation_status: "pending",
      counsellor_email: user?.email || "",
      counsellor_name: user?.full_name || "Career counsellor",
      attendance_rate: 0,
      present_refs: [],
      absent_refs: [],
      excused_refs: [],
      cross_institution: false,
      cross_institution_reason: "",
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
            institution: student.school || payload.institution,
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

  return (
    <div className="space-y-4">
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
        context={context}
      />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <FilterPanel
            dimensions={dimensions}
            filters={filters}
            onChange={setFilter}
            onClear={() => setFilters({})}
            activeCount={activeCount}
            matchCount={matched.length}
          />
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
        </div>

        <div className="xl:sticky xl:top-16 xl:self-start">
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
      </div>
    </div>
  );
}