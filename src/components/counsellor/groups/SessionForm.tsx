import { Btn, Detail, Field, Panel, inputCls, selectCls, textareaCls } from "@/components/counsellor/ui";

const WARNING_STYLES = {
  critical: "border-rose-200 bg-rose-50 text-rose-800",
  violet: "border-violet-200 bg-violet-50 text-violet-800",
  caution: "border-amber-200 bg-amber-50 text-amber-900",
};

const MODE_OPTIONS = [
  { key: "online", label: "Online" },
  { key: "in_person", label: "Offline (in person)" },
];

/** Session schedule fields. Online/offline is required; venue is required only for offline. */
export function SessionForm({
  form,
  setField,
  groupRef,
  selectedCount,
  warnings = [],
  onSubmit,
  saving,
  ready,
  online,
  title = "Schedule the group",
  description = "Choose online or offline. Offline sessions need a venue at the institution.",
  confirmLabel = "Confirm schedule",
  draftLabel = "Save as draft",
  showDraft = true,
}) {
  const isOffline = form.mode === "in_person";
  const isOnline = form.mode === "online";

  return (
    <Panel eyebrow="Session record" title={title} description={description}>
      <div className="grid items-start gap-x-3 gap-y-2 sm:grid-cols-2">
        <Detail label="Group reference" value={groupRef} />
        <Detail label="Participants" value={`${selectedCount} student${selectedCount === 1 ? "" : "s"}`} />
      </div>

      <div className="mt-3 grid items-start gap-x-4 gap-y-3 sm:grid-cols-2">
        <Field label="Group name">
          <input
            value={form.name}
            onChange={(event) => setField("name", event.target.value)}
            placeholder="Shared profile group"
            className={inputCls}
          />
        </Field>
        <Field label="Group theme">
          <input
            value={form.theme}
            onChange={(event) => setField("theme", event.target.value)}
            placeholder="e.g. Investigative · Analytical"
            className={inputCls}
          />
        </Field>
        <Field label="Date">
          <input type="date" value={form.date} onChange={(event) => setField("date", event.target.value)} className={inputCls} />
        </Field>
        <Field label="Online or offline" hint="Required — offline sessions also need a venue.">
          <select
            value={form.mode || ""}
            onChange={(event) => {
              const mode = event.target.value;
              setField("mode", mode);
              if (mode === "online") setField("venue", "");
            }}
            className={selectCls}
            aria-label="Online or offline"
          >
            <option value="">Select online or offline</option>
            {MODE_OPTIONS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Start time">
          <input type="time" value={form.start} onChange={(event) => setField("start", event.target.value)} className={inputCls} />
        </Field>
        <Field label="End time">
          <input type="time" value={form.end} onChange={(event) => setField("end", event.target.value)} className={inputCls} />
        </Field>
        {isOffline && (
          <Field label="Venue" hint="Required for offline sessions — room or hall at the institution." className="sm:col-span-2">
            <input
              value={form.venue}
              onChange={(event) => setField("venue", event.target.value)}
              placeholder="Room or hall at the institution"
              className={inputCls}
              required
            />
          </Field>
        )}
        {isOnline && (
          <Field label="Meeting link (optional)" hint="Students will be told the session is online." className="sm:col-span-2">
            <input
              value={form.venue}
              onChange={(event) => setField("venue", event.target.value)}
              placeholder="https://… or leave blank"
              className={inputCls}
            />
          </Field>
        )}
      </div>

      <div className="mt-2 space-y-2">
        <Field label="Purpose" hint="What students take away from this session.">
          <textarea
            value={form.purpose}
            onChange={(event) => setField("purpose", event.target.value)}
            placeholder="For example: compare science and health pathways together and agree next steps."
            className={textareaCls}
          />
        </Field>
        <Field label="Counselling objective" hint="Select at least one focus for the session.">
          <textarea
            value={form.objective}
            onChange={(event) => setField("objective", event.target.value)}
            placeholder="Career awareness and subject/stream exploration — no permanent stream decision."
            className={textareaCls}
          />
        </Field>
      </div>

      {warnings.length > 0 && (
        <div className="mt-2 space-y-1.5">
          {warnings.map((warning) => (
            <p
              key={warning.key}
              className={`rounded-md border px-2.5 py-1.5 text-[10.5px] leading-snug ${
                WARNING_STYLES[warning.tone] || WARNING_STYLES.caution
              }`}
            >
              {warning.text}
            </p>
          ))}
        </div>
      )}

      {!online && (
        <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10.5px] leading-snug text-amber-900">
          You are offline. Finishing the group saves a draft on this device until a connection returns.
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5">
        {showDraft && (
          <Btn variant="outline" onClick={() => onSubmit("draft")} disabled={saving || !ready}>
            {draftLabel}
          </Btn>
        )}
        <Btn onClick={() => onSubmit("scheduled")} disabled={saving || !ready}>
          {saving ? "Saving…" : confirmLabel}
        </Btn>
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
        Confirming schedules the session
        {isOffline ? " at the venue you entered" : isOnline ? " as an online session" : ""}
        . Attendance and discussion points are recorded on the group record afterwards.
      </p>
    </Panel>
  );
}
