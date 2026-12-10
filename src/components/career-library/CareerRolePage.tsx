"use client";

import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Moon,
  Scale,
  Settings,
  Sun,
  Sunset,
  Target,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { Link } from "@/lib/router";
import { formatSalaryLpa, getCareerRole } from "@/lib/careerLibraryHierarchy";

const ACCENT = "#94c45f";
const NAVY = "#1a365d";

function NumberedCard({
  number,
  title,
  icon: Icon,
  children,
}: {
  number: number;
  title: string;
  icon: any;
  children: any;
}) {
  return (
    <section className="mb-5 rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
      <div className="mb-4 flex items-start gap-3">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
          style={{ backgroundColor: ACCENT }}
        >
          {number}
        </div>
        <div className="flex items-center gap-2">
          <Icon className="h-5 w-5" style={{ color: ACCENT }} />
          <h2 className="font-heading text-lg font-bold text-foreground">{title}</h2>
        </div>
      </div>
      <div className="pl-0 sm:pl-12">{children}</div>
    </section>
  );
}

export function CareerRolePage({
  basePath,
  roleId,
}: {
  basePath: string;
  roleId: string;
}) {
  const found = getCareerRole(roleId);

  if (!found) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
        <p className="font-heading text-lg font-semibold">Role not found</p>
        <Link to={basePath} className="mt-3 inline-flex text-sm font-medium text-primary hover:underline">
          Back to Career Library
        </Link>
      </div>
    );
  }

  const { cluster, subcluster, role } = found;
  let n = 0;

  return (
    <div className="avenues-cl space-y-0">
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm">
        <Link to={basePath} className="inline-flex items-center gap-1 font-medium text-[#1a365d] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link to={`${basePath}/${cluster.id}`} className="text-[#1a365d] hover:underline">
          {cluster.clusterName}
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link to={`${basePath}/${cluster.id}/${subcluster.id}`} className="text-[#1a365d] hover:underline">
          {subcluster.subClusterName}
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="font-medium text-foreground">{role.roleName}</span>
      </div>

      <section
        className="relative overflow-hidden rounded-2xl border border-border min-h-[18rem] sm:min-h-[22rem]"
        style={{
          backgroundImage: `linear-gradient(to top, rgba(26,35,58,0.92) 0%, rgba(26,35,58,0.45) 50%, rgba(26,35,58,0.2) 100%), url("${role.roleImageURL}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="relative z-10 flex min-h-[18rem] flex-col items-center justify-center px-6 py-10 text-center sm:min-h-[22rem]">
          <div className="mb-4 flex items-center gap-3">
            <span className="h-px w-10 bg-white/50" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c6e89a]">Avenues Career Library</span>
            <span className="h-px w-10 bg-white/50" />
          </div>
          <h1 className="font-heading text-3xl font-bold text-white sm:text-4xl md:text-5xl">{role.roleName}</h1>
          {role.roleVibe ? <p className="mt-3 max-w-2xl text-base italic text-[#d7f0b0]">&ldquo;{role.roleVibe}&rdquo;</p> : null}
          <p className="mt-4 text-sm text-white/85">
            {cluster.clusterName} · {subcluster.subClusterName} · {role.occupationType}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl py-8">
        <NumberedCard number={++n} title="What is it?" icon={Settings}>
          <p className="mb-3 leading-relaxed text-muted-foreground">{role.roleShortDescription}</p>
          <p className="leading-relaxed text-muted-foreground">{role.roleDescription}</p>
        </NumberedCard>

        <NumberedCard number={++n} title="This job is for you if:" icon={Target}>
          <div className="space-y-3">
            {role.forYouDescription
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean)
              .map((line) => (
                <div key={line} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" style={{ color: ACCENT }} />
                  <span className="text-muted-foreground">{line}</span>
                </div>
              ))}
          </div>
        </NumberedCard>

        <NumberedCard number={++n} title="A Day in your Life" icon={Clock}>
          <div className="space-y-4 border-l-2 pl-5" style={{ borderColor: ACCENT }}>
            {role.dailyResponsibilities.map((day, i) => (
              <div key={i} className="grid gap-3 md:grid-cols-3">
                {day.morning ? (
                  <div className="rounded-xl border border-border bg-secondary/40 p-4">
                    <div className="mb-2 flex items-center gap-2 font-semibold">
                      <Sun className="h-4 w-4" style={{ color: ACCENT }} /> Morning
                    </div>
                    <p className="text-sm text-muted-foreground">{day.morning}</p>
                  </div>
                ) : null}
                {day.afternoon ? (
                  <div className="rounded-xl border border-border bg-secondary/40 p-4">
                    <div className="mb-2 flex items-center gap-2 font-semibold">
                      <Sunset className="h-4 w-4" style={{ color: ACCENT }} /> Afternoon
                    </div>
                    <p className="text-sm text-muted-foreground">{day.afternoon}</p>
                  </div>
                ) : null}
                {day.evening ? (
                  <div className="rounded-xl border border-border bg-secondary/40 p-4">
                    <div className="mb-2 flex items-center gap-2 font-semibold">
                      <Moon className="h-4 w-4" style={{ color: ACCENT }} /> Evening
                    </div>
                    <p className="text-sm text-muted-foreground">{day.evening}</p>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </NumberedCard>

        <NumberedCard number={++n} title="Common Entrance Exams" icon={GraduationCap}>
          <ul className="space-y-2">
            {role.commonEntranceExams.map((exam) => (
              <li key={exam} className="flex items-start gap-2 text-muted-foreground">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" style={{ color: ACCENT }} />
                {exam}
              </li>
            ))}
          </ul>
        </NumberedCard>

        <NumberedCard number={++n} title="Top External Certifications" icon={BookOpen}>
          <ul className="space-y-2">
            {role.topExternalCertifications.map((cert) => (
              <li key={cert} className="flex items-start gap-2 text-muted-foreground">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" style={{ color: ACCENT }} />
                {cert}
              </li>
            ))}
          </ul>
        </NumberedCard>

        <NumberedCard number={++n} title="Top 5 Skills" icon={Target}>
          <div className="space-y-3">
            {role.top5Skills.map((skill) => (
              <div key={skill.name} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" style={{ color: ACCENT }} />
                <div>
                  <span className="font-medium text-foreground">{skill.name}</span>
                  {skill.description ? <span className="text-muted-foreground">: {skill.description}</span> : null}
                </div>
              </div>
            ))}
          </div>
        </NumberedCard>

        <NumberedCard number={++n} title="How to Get There (The Path)" icon={GraduationCap}>
          <div className="space-y-4 border-l-2 pl-5" style={{ borderColor: ACCENT }}>
            <div>
              <h4 className="mb-1 flex items-center gap-2 font-semibold">
                <BookOpen className="h-4 w-4" style={{ color: ACCENT }} /> Education
              </h4>
              <p className="text-sm text-muted-foreground">{role.education}</p>
            </div>
            {role.roadMap.map((step) => (
              <div key={step} className="relative">
                <div className="absolute -left-[27px] h-3.5 w-3.5 rounded-full" style={{ backgroundColor: ACCENT }} />
                <p className="text-sm text-muted-foreground">{step}</p>
              </div>
            ))}
          </div>
        </NumberedCard>

        <NumberedCard number={++n} title="The Honest Truth" icon={Scale}>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold text-emerald-900">
                <ThumbsUp className="h-4 w-4" /> The Good
              </div>
              <p className="text-sm text-emerald-900/80">{role.honestTruth.good}</p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold text-rose-900">
                <ThumbsDown className="h-4 w-4" /> The Bad
              </div>
              <p className="text-sm text-rose-900/80">{role.honestTruth.bad}</p>
            </div>
          </div>
        </NumberedCard>

        <section
          className="mb-5 overflow-hidden rounded-2xl border border-transparent p-6 text-white sm:p-8"
          style={{ background: `linear-gradient(135deg, ${NAVY}, #243b67)` }}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c6e89a]">Salary Range</p>
          <p className="mt-2 font-heading text-2xl font-bold sm:text-3xl">
            {formatSalaryLpa(role.salaryMinInr, role.salaryMaxInr)}
          </p>
          <p className="mt-2 text-sm text-white/75">Indicative India private-sector range · RIASEC {role.threeRiasecCode}</p>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Related occupations</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {subcluster.roles
              .filter((r) => r.id !== role.id)
              .map((r) => (
                <Link
                  key={r.id}
                  to={`${basePath}/roles/${r.id}`}
                  className="rounded-full border border-border bg-secondary/50 px-3 py-1.5 text-xs font-medium hover:border-[#94c45f] hover:bg-[#94c45f]/15"
                >
                  {r.roleName}
                </Link>
              ))}
          </div>
        </section>
      </div>
    </div>
  );
}
