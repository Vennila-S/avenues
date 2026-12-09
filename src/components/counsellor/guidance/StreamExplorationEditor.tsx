"use client";

import type { SelectedStreamOption, SelectedSubjectOption } from "@/lib/careerReport";
import { Btn, Chip, Field, inputCls, textareaCls } from "@/components/counsellor/ui";
import { cn } from "@/lib/utils";

type Mode = "streams" | "subjects" | "edit" | "preferences" | "review";

type Props = {
  mode: Mode;
  streams: SelectedStreamOption[];
  subjects: SelectedSubjectOption[];
  onStreamsChange: (next: SelectedStreamOption[]) => void;
  onSubjectsChange: (next: SelectedSubjectOption[]) => void;
};

function statusTone(status: SelectedStreamOption["status"]) {
  if (status === "primary") return "positive";
  if (status === "backup") return "caution";
  return "neutral";
}

function reorderStreamPreferences(streams: SelectedStreamOption[]) {
  const selected = streams.filter((row) => row.selected).sort((a, b) => a.preference - b.preference);
  const unselected = streams.filter((row) => !row.selected);
  return [
    ...selected.map((row, index) => ({ ...row, preference: index + 1 })),
    ...unselected.map((row) => ({ ...row, preference: 0 })),
  ];
}

export function StreamExplorationEditor({
  mode,
  streams,
  subjects,
  onStreamsChange,
  onSubjectsChange,
}: Props) {
  const selectedStreams = streams.filter((row) => row.selected).sort((a, b) => a.preference - b.preference);
  const selectedSubjects = subjects.filter((row) => row.selected).sort((a, b) => b.score - a.score);
  const groups = [...new Set(subjects.map((row) => row.group))];

  if (mode === "streams") {
    return (
      <div className="space-y-3">
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          Stream recommendations from the current career profile (edited plan when saved, otherwise the assessment —
          Class 9–10 mapping toward Class 11). Select streams to
          explore with the student — primary and backup are pre-selected.
        </p>
        <div className="space-y-2">
          {streams.map((stream) => (
            <label
              key={stream.key}
              className={cn(
                "flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors",
                stream.selected ? "border-primary/40 bg-primary/5" : "border-border bg-card hover:bg-secondary/40",
              )}
            >
              <input
                type="checkbox"
                checked={stream.selected}
                onChange={(event) => {
                  const next = streams.map((row) =>
                    row.key === stream.key ? { ...row, selected: event.target.checked } : row,
                  );
                  onStreamsChange(reorderStreamPreferences(next));
                }}
                className="mt-1 h-4 w-4 rounded border-input"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="font-heading text-[14px] font-semibold tracking-tight">{stream.title}</p>
                  <Chip tone={statusTone(stream.status)}>{stream.statusLabel}</Chip>
                </div>
                <p className="mt-1 text-[12px] text-muted-foreground">{stream.subjects.join(" · ")}</p>
                {stream.careers && (
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-foreground/80">{stream.careers}</p>
                )}
              </div>
            </label>
          ))}
        </div>
        <p className="text-[10.5px] text-muted-foreground">
          {selectedStreams.length} stream{selectedStreams.length === 1 ? "" : "s"} selected for exploration.
        </p>
      </div>
    );
  }

  if (mode === "subjects") {
    return (
      <div className="space-y-3">
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          Subject affinities from the current career profile. Top scores are pre-selected — add or remove subjects the
          student should explore before Class 11 choices.
        </p>
        <div className="grid gap-3 lg:grid-cols-2">
          {groups.map((group) => {
            const rows = subjects.filter((row) => row.group === group);
            return (
              <section key={group} className="rounded-xl border border-border p-3">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-primary">{group}</p>
                <ul className="mt-2 space-y-1.5">
                  {rows.map((row) => (
                    <li key={row.id}>
                      <label className="flex items-start gap-2 rounded-lg px-1.5 py-1 hover:bg-secondary/50">
                        <input
                          type="checkbox"
                          checked={row.selected}
                          onChange={(event) =>
                            onSubjectsChange(
                              subjects.map((item) =>
                                item.id === row.id ? { ...item, selected: event.target.checked } : item,
                              ),
                            )
                          }
                          className="mt-1 h-3.5 w-3.5 rounded border-input"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="text-[12px] font-medium">{row.subject}</span>
                            <span className="tabular-nums text-[11px] text-muted-foreground">{row.score}%</span>
                          </span>
                          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-secondary">
                            <span
                              className="block h-full rounded-full bg-teal-600"
                              style={{ width: `${Math.max(4, Math.min(100, row.score))}%` }}
                            />
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
        <p className="text-[10.5px] text-muted-foreground">
          {selectedSubjects.length} subject{selectedSubjects.length === 1 ? "" : "s"} marked for exploration.
        </p>
      </div>
    );
  }

  if (mode === "edit") {
    return (
      <div className="space-y-4">
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          Edit selected streams and subjects from the report. Notes stay with this exploration record.
        </p>

        {!selectedStreams.length ? (
          <p className="text-[12px] text-muted-foreground">No streams selected. Choose streams in the previous step.</p>
        ) : (
          selectedStreams.map((stream) => (
            <article key={stream.key} className="rounded-xl border border-border p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-primary">
                    Preference {stream.preference}
                  </p>
                  <h3 className="mt-0.5 font-heading text-[15px] font-semibold">{stream.title}</h3>
                </div>
                <Chip tone={statusTone(stream.status)}>{stream.statusLabel}</Chip>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Field label="Stream title" className="sm:col-span-2">
                  <input
                    value={stream.title}
                    onChange={(event) =>
                      onStreamsChange(
                        streams.map((row) => (row.key === stream.key ? { ...row, title: event.target.value } : row)),
                      )
                    }
                    className={inputCls}
                  />
                </Field>
                <Field label="Core subjects (comma-separated)" className="sm:col-span-2">
                  <input
                    value={stream.subjects.join(", ")}
                    onChange={(event) =>
                      onStreamsChange(
                        streams.map((row) =>
                          row.key === stream.key
                            ? {
                                ...row,
                                subjects: event.target.value
                                  .split(",")
                                  .map((part) => part.trim())
                                  .filter(Boolean),
                              }
                            : row,
                        ),
                      )
                    }
                    className={inputCls}
                  />
                </Field>
                <Field label="Careers / pathways linked" className="sm:col-span-2">
                  <textarea
                    value={stream.careers || ""}
                    onChange={(event) =>
                      onStreamsChange(
                        streams.map((row) =>
                          row.key === stream.key ? { ...row, careers: event.target.value } : row,
                        ),
                      )
                    }
                    className={`${textareaCls} min-h-[56px]`}
                  />
                </Field>
                <Field label="Counsellor notes" className="sm:col-span-2">
                  <textarea
                    value={stream.counsellor_notes || ""}
                    onChange={(event) =>
                      onStreamsChange(
                        streams.map((row) =>
                          row.key === stream.key ? { ...row, counsellor_notes: event.target.value } : row,
                        ),
                      )
                    }
                    placeholder="Discussion notes for this stream"
                    className={`${textareaCls} min-h-[56px]`}
                  />
                </Field>
              </div>
            </article>
          ))
        )}

        <div className="rounded-xl border border-border p-3.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Selected subjects to explore
          </p>
          {!selectedSubjects.length ? (
            <p className="mt-2 text-[12px] text-muted-foreground">No subjects selected yet.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {selectedSubjects.map((row) => (
                <li key={row.id} className="rounded-lg border border-border px-2.5 py-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-[12px] font-medium">
                      {row.subject}{" "}
                      <span className="text-[10.5px] font-normal text-muted-foreground">· {row.group}</span>
                    </p>
                    <span className="tabular-nums text-[11px] text-muted-foreground">{row.score}%</span>
                  </div>
                  <Field label="Exploration note" className="mt-1.5">
                    <input
                      value={row.note || ""}
                      onChange={(event) =>
                        onSubjectsChange(
                          subjects.map((item) => (item.id === row.id ? { ...item, note: event.target.value } : item)),
                        )
                      }
                      placeholder="Why explore this subject"
                      className={inputCls}
                    />
                  </Field>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  }

  if (mode === "preferences") {
    if (!selectedStreams.length) {
      return <p className="text-[12px] text-muted-foreground">Select streams before setting preferences.</p>;
    }

    return (
      <div className="space-y-3">
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          Rank streams for discussion. Preference 1 is the primary exploration focus — not a final Class 11 decision.
        </p>
        {selectedStreams.map((stream, index) => (
          <div key={stream.key} className="rounded-xl border border-border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-heading text-[14px] font-semibold">{stream.title}</p>
              <div className="flex items-center gap-1.5">
                <Btn
                  variant="outline"
                  disabled={index === 0}
                  onClick={() => {
                    const ordered = [...selectedStreams];
                    const swap = ordered[index - 1];
                    ordered[index - 1] = ordered[index];
                    ordered[index] = swap;
                    const ranked = ordered.map((row, i) => ({ ...row, preference: i + 1 }));
                    onStreamsChange([...ranked, ...streams.filter((row) => !row.selected)]);
                  }}
                >
                  Move up
                </Btn>
                <Btn
                  variant="outline"
                  disabled={index === selectedStreams.length - 1}
                  onClick={() => {
                    const ordered = [...selectedStreams];
                    const swap = ordered[index + 1];
                    ordered[index + 1] = ordered[index];
                    ordered[index] = swap;
                    const ranked = ordered.map((row, i) => ({ ...row, preference: i + 1 }));
                    onStreamsChange([...ranked, ...streams.filter((row) => !row.selected)]);
                  }}
                >
                  Move down
                </Btn>
                <Chip tone="ember">Preference {stream.preference}</Chip>
              </div>
            </div>
            <Field label="Preference note" className="mt-2">
              <textarea
                value={stream.preferenceNote || ""}
                onChange={(event) =>
                  onStreamsChange(
                    streams.map((row) =>
                      row.key === stream.key ? { ...row, preferenceNote: event.target.value } : row,
                    ),
                  )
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
        Review stream and subject exploration before download or follow-up. Items follow the current career profile
        and counsellor edits.
      </p>

      <div className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Streams</p>
        {!selectedStreams.length ? (
          <p className="text-[12px] text-muted-foreground">No streams selected.</p>
        ) : (
          selectedStreams.map((stream) => (
            <article key={stream.key} className="rounded-xl border border-border p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-primary">
                    Preference {stream.preference}
                  </p>
                  <h3 className="mt-0.5 font-heading text-[15px] font-semibold">{stream.title}</h3>
                </div>
                <Chip tone={statusTone(stream.status)}>{stream.statusLabel}</Chip>
              </div>
              <p className="mt-1.5 text-[12px] text-muted-foreground">{stream.subjects.join(" · ")}</p>
              {stream.careers && <p className="mt-1 text-[11.5px] leading-relaxed">{stream.careers}</p>}
              {stream.preferenceNote && (
                <p className="mt-1.5 text-[11px]">
                  <span className="font-medium">Preference note:</span> {stream.preferenceNote}
                </p>
              )}
              {stream.counsellor_notes && (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  <span className="font-medium text-foreground">Notes:</span> {stream.counsellor_notes}
                </p>
              )}
            </article>
          ))
        )}
      </div>

      <div className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Subjects to explore ({selectedSubjects.length})
        </p>
        {!selectedSubjects.length ? (
          <p className="text-[12px] text-muted-foreground">No subjects selected.</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-left text-[11.5px]">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Subject</th>
                  <th className="px-3 py-2 font-medium">Group</th>
                  <th className="px-3 py-2 font-medium">Score</th>
                  <th className="px-3 py-2 font-medium">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {selectedSubjects.map((row) => (
                  <tr key={row.id}>
                    <td className="px-3 py-2 font-medium">{row.subject}</td>
                    <td className="px-3 py-2 text-muted-foreground">{row.group}</td>
                    <td className="px-3 py-2 tabular-nums">{row.score}%</td>
                    <td className="px-3 py-2 text-muted-foreground">{row.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
