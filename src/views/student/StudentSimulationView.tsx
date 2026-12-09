"use client";

import { useEffect, useMemo, useState } from "react";
import { BookmarkPlus, Compass, GraduationCap, Route, Sparkles, Target } from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/student/StudentProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { getLiveCareers, getLiveColleges, getLiveExams, getLiveSkills } from "@/lib/studentLiveCatalog";

export default function StudentSimulationView() {
  const { student, assessments, logCareerHistory } = useStudent();
  const latest = assessments[0];

  const [stream, setStream] = useState(student?.stream && student.stream !== "Undecided" ? student.stream : "Science");
  const [riasec, setRiasec] = useState<string>(latest?.interest_primary || "Investigative");
  const [goalHorizon, setGoalHorizon] = useState("ug_degree");
  const [skillFocus, setSkillFocus] = useState("digital_analytical");
  const [liveCareers, setLiveCareers] = useState<ReturnType<typeof getLiveCareers>>([]);
  const [liveColleges, setLiveColleges] = useState<ReturnType<typeof getLiveColleges>>([]);
  const [liveExams, setLiveExams] = useState<ReturnType<typeof getLiveExams>>([]);
  const [liveSkills, setLiveSkills] = useState<ReturnType<typeof getLiveSkills>>([]);

  useEffect(() => {
    setLiveCareers(getLiveCareers());
    setLiveColleges(getLiveColleges());
    setLiveExams(getLiveExams());
    setLiveSkills(getLiveSkills());
  }, []);

  const simulation = useMemo(() => {
    const matchedCareers = liveCareers.filter((c) => {
      const streamOk =
        c.stream.toLowerCase().includes(stream.toLowerCase()) || stream === "All" || c.riasec === riasec;
      return streamOk;
    }).sort((a, b) => (a.riasec === riasec ? -1 : 1) - (b.riasec === riasec ? -1 : 1));

    const matchedColleges = liveColleges.filter((col) =>
      col.streams.some((s) => s.toLowerCase().includes(stream.toLowerCase()) || (stream === "Vocational" && s === "Vocational")),
    );
    const matchedExams = liveExams.filter(
      (ex) => ex.stream.toLowerCase().includes(stream.toLowerCase()) || ex.stream === "All Streams",
    );
    const matchedSkills = liveSkills.filter((sk) =>
      skillFocus === "digital_analytical"
        ? sk.category.toLowerCase().includes("digital") || sk.category.toLowerCase().includes("guide")
        : skillFocus === "healthcare_community"
          ? sk.category.toLowerCase().includes("health") || sk.category.toLowerCase().includes("vocational")
          : sk.category.toLowerCase().includes("entrepreneur") || sk.category.toLowerCase().includes("vocational"),
    );

    const alignmentScore =
      (latest?.interest_primary === riasec ? 52 : 38) +
      (stream !== "Undecided" ? 28 : 15) +
      (goalHorizon === "ug_degree" ? 16 : 14);

    return {
      score: Math.min(98, alignmentScore),
      topCareers: (matchedCareers.length ? matchedCareers : liveCareers).slice(0, 4),
      colleges: (matchedColleges.length ? matchedColleges : liveColleges).slice(0, 3),
      exams: (matchedExams.length ? matchedExams : liveExams).slice(0, 3),
      skills: (matchedSkills.length ? matchedSkills : liveSkills).slice(0, 2),
      phases: [
        {
          step: "Immediate (Next 30 days)",
          detail: `Confirm ${stream} subject combination and shortlist ${matchedCareers[0]?.title || "target role"}`,
        },
        {
          step: "Medium term (3–6 months)",
          detail: `Register for ${matchedExams[0]?.name || "CUET"} and complete ${matchedSkills[0]?.title || "foundational skill module"}`,
        },
        {
          step: goalHorizon === "vocational_track" ? "Placement / NSQF Entry (6–12 months)" : "Higher Education Entry (6–18 months)",
          detail: `Target admission to ${matchedColleges[0]?.name || "regional degree/NSQF institution"} with Post-Matric scholarship support`,
        },
      ],
    };
  }, [stream, riasec, goalHorizon, skillFocus, latest, liveCareers, liveColleges, liveExams, liveSkills]);

  function saveScenario() {
    logCareerHistory({
      item_type: "Simulation",
      title: `${stream} · ${riasec} (${simulation.topCareers[0]?.title || "Pathway"})`,
      cluster: riasec,
      action: `Simulated scenario (${simulation.score}% fit)`,
    });
    toast.success("Saved scenario simulation to your Career History!");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Interactive pathway explorer"
        title="Scenario-based career simulation"
        description="Test different 'What-If' combinations of Academic Stream, RIASEC Interest, and Skill Focus to preview eligible courses, entrance exams, and colleges."
        actions={
          <Button onClick={saveScenario}>
            <BookmarkPlus className="mr-1.5 h-4 w-4" /> Save simulation to history
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.3fr]">
        <SectionCard title="Configure scenario inputs" description="Adjust variables to simulate outcomes">
          <div className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <Label htmlFor="sim-stream">Target academic stream</Label>
              <select
                id="sim-stream"
                value={stream}
                onChange={(e) => setStream(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {["Science", "Arts", "Commerce", "Vocational"].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sim-riasec">Simulated RIASEC strength</Label>
              <select
                id="sim-riasec"
                value={riasec}
                onChange={(e) => setRiasec(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {["Investigative", "Social", "Artistic", "Enterprising", "Realistic", "Conventional"].map((r) => (
                  <option key={r} value={r}>
                    {r} {latest?.interest_primary === r ? "(Your assessed top match)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sim-horizon">Post-school pathway focus</Label>
              <select
                id="sim-horizon"
                value={goalHorizon}
                onChange={(e) => setGoalHorizon(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="ug_degree">University Degree + Competitive Exams</option>
                <option value="vocational_track">NSQF Vocational & Early Employment</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sim-skill">Skill accelerator focus</Label>
              <select
                id="sim-skill"
                value={skillFocus}
                onChange={(e) => setSkillFocus(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="digital_analytical">Digital, Data &amp; Analytical Skills</option>
                <option value="healthcare_community">Allied Health &amp; Community Service</option>
                <option value="enterprise_voc">Local Enterprise &amp; Vocational Trades</option>
              </select>
            </div>

            <div className="rounded-xl border border-primary/25 bg-primary/5 p-3.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-semibold text-primary">Pathway Alignment Fit</span>
                <span className="font-heading text-base font-bold text-primary">{simulation.score}%</span>
              </div>
              <Progress value={simulation.score} className="h-2" />
              <p className="mt-2 text-[11px] text-muted-foreground">
                {latest?.interest_primary === riasec
                  ? "Strong alignment with your completed 106-question psychometric profile."
                  : "What-if exploration scenario. Discuss alternatives with your counsellor before switching streams."}
              </p>
            </div>
          </div>
        </SectionCard>

        <div className="space-y-4">
          <SectionCard
            title="Simulated career matches"
            description={`Top roles unlocked for ${stream} + ${riasec}`}
            action={<Sparkles className="h-4 w-4 text-primary" />}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {simulation.topCareers.map((career) => (
                <div key={career.id} className="rounded-xl border p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline">{career.riasec}</Badge>
                    <Badge variant="secondary">{career.tier}</Badge>
                  </div>
                  <p className="mt-2 font-semibold">{career.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{career.salaryRange}</p>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    <strong>Exams:</strong> {career.entranceExams.join(", ")}
                  </p>
                </div>
              ))}
            </div>
          </SectionCard>

          <div className="grid gap-4 md:grid-cols-2">
            <SectionCard title="Eligible entrance exams & colleges" action={<GraduationCap className="h-4 w-4 text-primary" />}>
              <div className="space-y-2 text-xs">
                {simulation.exams.map((ex) => (
                  <div key={ex.id} className="rounded-lg bg-secondary/40 p-2.5">
                    <p className="font-semibold">{ex.name}</p>
                    <p className="text-[11px] text-muted-foreground">{ex.examWindow} · {ex.level}</p>
                  </div>
                ))}
                {simulation.colleges.map((col) => (
                  <div key={col.id} className="rounded-lg border p-2.5">
                    <p className="flex items-center gap-1 font-semibold"><Compass className="h-3.5 w-3.5 text-primary" /> {col.name}</p>
                    <p className="text-[11px] text-muted-foreground">{col.city} · {col.annualFeeRange}</p>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Simulated execution roadmap" action={<Route className="h-4 w-4 text-primary" />}>
              <div className="space-y-2.5 text-xs">
                {simulation.phases.map((p) => (
                  <div key={p.step} className="rounded-xl border p-3">
                    <p className="flex items-center gap-1.5 font-semibold text-primary">
                      <Target className="h-3.5 w-3.5" /> {p.step}
                    </p>
                    <p className="mt-1 text-muted-foreground">{p.detail}</p>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        </div>
      </div>
    </div>
  );
}
