"use client";

import type { SelectedPathwayPlan } from "@/lib/careerReport";
import { Btn, Chip, Field, inputCls, textareaCls } from "@/components/counsellor/ui";
import { cn } from "@/lib/utils";

type Mode = "select" | "edit" | "preferences" | "review";

type Props = {
  mode: Mode;
  pathways: SelectedPathwayPlan[];
  onChange: (next: SelectedPathwayPlan[]) => void;
};

function updatePathway(
  pathways: SelectedPathwayPlan[],
  id: string,
  patch: Partial<SelectedPathwayPlan>,
  onChange: (next: SelectedPathwayPlan[]) => void,
) {
  onChange(pathways.map((row) => (row.id === id ? { ...row, ...patch } : row)));
}

function reorderPreferences(pathways: SelectedPathwayPlan[]) {
  const selected = pathways.filter((row) => row.selected).sort((a, b) => a.preference - b.preference);
  const unselected = pathways.filter((row) => !row.selected);
  const ranked = selected.map((row, index) => ({ ...row, preference: index + 1 }));
  return [...ranked, ...unselected.map((row) => ({ ...row, preference: 0 }))];
}

export function PathwayPlanEditor({ mode, pathways, onChange }: Props) {
  const selected = pathways.filter((row) => row.selected).sort((a, b) => a.preference - b.preference);

  if (mode === "select") {
    return (
      <div className="space-y-3">
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          Top 5 clusters from the student&apos;s current career profile (edited plan when saved, otherwise the
          assessment). Choose which pathways to include — each carries entrance exams and a sub-cluster roadmap.
        </p>
        <div className="space-y-2">
          {pathways.map((pathway) => (
            <label
              key={pathway.id}
              className={cn(
                "flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors",
                pathway.selected ? "border-primary/40 bg-primary/5" : "border-border bg-card hover:bg-secondary/40",
              )}
            >
              <input
                type="checkbox"
                checked={pathway.selected}
                onChange={(event) => {
                  const next = pathways.map((row) =>
                    row.id === pathway.id ? { ...row, selected: event.target.checked } : row,
                  );
                  onChange(reorderPreferences(next));
                }}
                className="mt-1 h-4 w-4 rounded border-input"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-heading text-[14px] font-semibold tracking-tight">{pathway.title}</p>
                  <Chip tone={pathway.selected ? "positive" : "neutral"}>
                    {pathway.score != null ? `${pathway.score}% match` : "From report"}
                  </Chip>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground line-clamp-2">
                  {pathway.summary}
                </p>
                <p className="mt-1.5 text-[10.5px] text-muted-foreground">
                  Exams: {pathway.entrance_exams || "—"}
                </p>
              </div>
            </label>
          ))}
        </div>
        <p className="text-[10.5px] text-muted-foreground">
          {selected.length} pathway{selected.length === 1 ? "" : "s"} selected for this student.
        </p>
      </div>
    );
  }

  if (mode === "edit") {
    if (!selected.length) {
      return (
        <p className="text-[12px] text-muted-foreground">
          No pathways selected yet. Go back to “Choose pathways” and select at least one cluster.
        </p>
      );
    }

    return (
      <div className="space-y-4">
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          Edit report-sourced subjects, entrance exams, roadmap and counsellor notes for each selected pathway.
        </p>
        {selected.map((pathway) => (
          <article key={pathway.id} className="rounded-xl border border-border p-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-primary">
                  Preference {pathway.preference}
                </p>
                <h3 className="mt-0.5 font-heading text-[15px] font-semibold tracking-tight">{pathway.title}</h3>
              </div>
              <Chip tone="positive">{pathway.score}% match</Chip>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Field label="Pathway title" className="sm:col-span-2">
                <input
                  value={pathway.title}
                  onChange={(event) => updatePathway(pathways, pathway.id, { title: event.target.value }, onChange)}
                  className={inputCls}
                />
              </Field>
              <Field label="Required subjects" className="sm:col-span-2">
                <textarea
                  value={pathway.subjects || ""}
                  onChange={(event) => updatePathway(pathways, pathway.id, { subjects: event.target.value }, onChange)}
                  className={`${textareaCls} min-h-[56px]`}
                />
              </Field>
              <Field label="Educational qualifications">
                <textarea
                  value={pathway.entry_qualifications || ""}
                  onChange={(event) =>
                    updatePathway(pathways, pathway.id, { entry_qualifications: event.target.value }, onChange)
                  }
                  className={`${textareaCls} min-h-[56px]`}
                />
              </Field>
              <Field label="Eligibility criteria">
                <textarea
                  value={pathway.entry_eligibility || ""}
                  onChange={(event) =>
                    updatePathway(pathways, pathway.id, { entry_eligibility: event.target.value }, onChange)
                  }
                  className={`${textareaCls} min-h-[56px]`}
                />
              </Field>
              <Field label="Summary" className="sm:col-span-2">
                <textarea
                  value={pathway.summary || ""}
                  onChange={(event) => updatePathway(pathways, pathway.id, { summary: event.target.value }, onChange)}
                  className={`${textareaCls} min-h-[70px]`}
                />
              </Field>
              <Field label="Counsellor notes" className="sm:col-span-2">
                <textarea
                  value={pathway.counsellor_notes || ""}
                  onChange={(event) =>
                    updatePathway(pathways, pathway.id, { counsellor_notes: event.target.value }, onChange)
                  }
                  placeholder="Notes for this pathway discussion"
                  className={`${textareaCls} min-h-[56px]`}
                />
              </Field>
            </div>

            <div className="mt-3 rounded-lg border border-border bg-secondary/30 p-2.5">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Entrance exams (from report)
              </p>
              <ul className="mt-1.5 space-y-1">
                {(pathway.entranceExamRows || []).map((exam, index) => (
                  <li key={`${pathway.id}-exam-${index}`} className="grid gap-1.5 sm:grid-cols-[1fr_1.2fr]">
                    <input
                      value={exam.level}
                      onChange={(event) => {
                        const rows = [...(pathway.entranceExamRows || [])];
                        rows[index] = { ...rows[index], level: event.target.value };
                        updatePathway(
                          pathways,
                          pathway.id,
                          {
                            entranceExamRows: rows,
                            entrance_exams: rows.map((row) => `${row.level}: ${row.exams}`).join(" · "),
                          },
                          onChange,
                        );
                      }}
                      className={inputCls}
                    />
                    <input
                      value={exam.exams}
                      onChange={(event) => {
                        const rows = [...(pathway.entranceExamRows || [])];
                        rows[index] = { ...rows[index], exams: event.target.value };
                        updatePathway(
                          pathways,
                          pathway.id,
                          {
                            entranceExamRows: rows,
                            entrance_exams: rows.map((row) => `${row.level}: ${row.exams}`).join(" · "),
                          },
                          onChange,
                        );
                      }}
                      className={inputCls}
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-3 overflow-x-auto rounded-lg border border-border">
              <p className="border-b border-border bg-secondary/40 px-2.5 py-1.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Sub-cluster roadmap (from report)
              </p>
              <table className="w-full min-w-[640px] text-left text-[11px]">
                <thead>
                  <tr className="border-b border-border text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
                    <th className="px-2.5 py-1.5 font-medium">Sub-cluster</th>
                    <th className="px-2.5 py-1.5 font-medium">High school</th>
                    <th className="px-2.5 py-1.5 font-medium">Undergraduate</th>
                    <th className="px-2.5 py-1.5 font-medium">Postgraduate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {(pathway.roadmap || []).map((row, index) => (
                    <tr key={`${pathway.id}-road-${index}`}>
                      {(["subCluster", "highSchool", "undergraduate", "postgraduate"] as const).map((field) => (
                        <td key={field} className="px-1.5 py-1 align-top">
                          <textarea
                            value={row[field]}
                            onChange={(event) => {
                              const roadmap = [...(pathway.roadmap || [])];
                              roadmap[index] = { ...roadmap[index], [field]: event.target.value };
                              updatePathway(pathways, pathway.id, { roadmap }, onChange);
                            }}
                            className={`${textareaCls} min-h-[48px] text-[10.5px]`}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        ))}
      </div>
    );
  }

  if (mode === "preferences") {
    if (!selected.length) {
      return <p className="text-[12px] text-muted-foreground">Select pathways before setting preferences.</p>;
    }

    return (
      <div className="space-y-3">
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          Rank the selected pathways and add a short preference note. Preference 1 is the primary recommendation for
          discussion — not a compulsory choice.
        </p>
        {selected.map((pathway, index) => (
          <div key={pathway.id} className="rounded-xl border border-border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-heading text-[14px] font-semibold">{pathway.title}</p>
              <div className="flex items-center gap-1.5">
                <Btn
                  variant="outline"
                  disabled={index === 0}
                  onClick={() => {
                    const ordered = [...selected];
                    const swap = ordered[index - 1];
                    ordered[index - 1] = ordered[index];
                    ordered[index] = swap;
                    const ranked = ordered.map((row, i) => ({ ...row, preference: i + 1 }));
                    const unselected = pathways.filter((row) => !row.selected);
                    onChange([...ranked, ...unselected]);
                  }}
                >
                  Move up
                </Btn>
                <Btn
                  variant="outline"
                  disabled={index === selected.length - 1}
                  onClick={() => {
                    const ordered = [...selected];
                    const swap = ordered[index + 1];
                    ordered[index + 1] = ordered[index];
                    ordered[index] = swap;
                    const ranked = ordered.map((row, i) => ({ ...row, preference: i + 1 }));
                    const unselected = pathways.filter((row) => !row.selected);
                    onChange([...ranked, ...unselected]);
                  }}
                >
                  Move down
                </Btn>
                <Chip tone="ember">Preference {pathway.preference}</Chip>
              </div>
            </div>
            <Field label="Preference note" className="mt-2">
              <textarea
                value={pathway.preferenceNote || ""}
                onChange={(event) =>
                  updatePathway(pathways, pathway.id, { preferenceNote: event.target.value }, onChange)
                }
                placeholder="Why this ranking for this student"
                className={`${textareaCls} min-h-[52px]`}
              />
            </Field>
          </div>
        ))}
      </div>
    );
  }

  // review
  return (
    <div className="space-y-3">
      <p className="text-[11.5px] leading-relaxed text-muted-foreground">
        Review the plan before download or submit. Pathways below are ranked by counsellor preference and include report
        entrance exams and roadmaps.
      </p>
      {!selected.length ? (
        <p className="text-[12px] text-muted-foreground">No pathways selected.</p>
      ) : (
        selected.map((pathway) => (
          <article key={pathway.id} className="rounded-xl border border-border bg-card p-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-primary">
                  Preference {pathway.preference}
                </p>
                <h3 className="mt-0.5 font-heading text-[15px] font-semibold">{pathway.title}</h3>
              </div>
              <Chip tone="positive">{pathway.score}% match</Chip>
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">{pathway.summary}</p>
            {pathway.preferenceNote && (
              <p className="mt-1.5 text-[11px] text-foreground/80">
                <span className="font-medium">Preference note:</span> {pathway.preferenceNote}
              </p>
            )}
            <dl className="mt-2 grid gap-2 text-[11px] sm:grid-cols-2">
              <div>
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Subjects</dt>
                <dd className="mt-0.5">{pathway.subjects || "—"}</dd>
              </div>
              <div>
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Exams</dt>
                <dd className="mt-0.5">{pathway.entrance_exams || "—"}</dd>
              </div>
              <div>
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Qualifications
                </dt>
                <dd className="mt-0.5">{pathway.entry_qualifications || "—"}</dd>
              </div>
              <div>
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Eligibility
                </dt>
                <dd className="mt-0.5">{pathway.entry_eligibility || "—"}</dd>
              </div>
            </dl>
            {(pathway.roadmap || []).length > 0 && (
              <div className="mt-2 overflow-x-auto rounded-lg border border-border">
                <table className="w-full min-w-[560px] text-left text-[10.5px]">
                  <thead>
                    <tr className="border-b border-border bg-secondary/40 text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                      <th className="px-2 py-1.5 font-medium">Sub-cluster</th>
                      <th className="px-2 py-1.5 font-medium">High school</th>
                      <th className="px-2 py-1.5 font-medium">UG</th>
                      <th className="px-2 py-1.5 font-medium">PG</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {(pathway.roadmap || []).map((row) => (
                      <tr key={`${pathway.id}-${row.subCluster}`}>
                        <td className="px-2 py-1.5 font-medium">{row.subCluster}</td>
                        <td className="px-2 py-1.5 text-muted-foreground">{row.highSchool}</td>
                        <td className="px-2 py-1.5 text-muted-foreground">{row.undergraduate}</td>
                        <td className="px-2 py-1.5 text-muted-foreground">{row.postgraduate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        ))
      )}
    </div>
  );
}
