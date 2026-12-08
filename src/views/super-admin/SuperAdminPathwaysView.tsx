"use client";

import { useState } from "react";
import { Compass, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SuperAdminPathwaysView() {
  const { pathways, mutate } = useSuperAdmin();
  const [draft, setDraft] = useState({
    title: "",
    cluster: "Investigative",
    stream: "Science",
    demand: "high",
    summary: "",
    subjects: "",
    entrance_exams: "",
  });

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.title.trim()) return;
    mutate(
      "Added career pathway",
      draft.title.trim(),
      `${draft.cluster} · ${draft.stream}`,
      (_sa, store) => {
        store.Pathway.unshift({
          id: `pw-${Date.now()}`,
          title: draft.title.trim(),
          cluster: draft.cluster,
          stream: draft.stream,
          demand: draft.demand,
          summary: draft.summary.trim() || "Configured career pathway option.",
          subjects: draft.subjects.trim() || "Core stream subjects",
          entrance_exams: draft.entrance_exams.trim() || "CUET",
          created_date: new Date().toISOString(),
        });
      },
    );
    setDraft({ title: "", cluster: "Investigative", stream: "Science", demand: "high", summary: "", subjects: "", entrance_exams: "" });
    toast.success("Career pathway added to student Explore Career Library");
  }

  function handleRemove(id: string, title: string) {
    mutate(
      "Removed career pathway",
      title,
      "Removed from platform pathway catalogue",
      (_sa, store) => {
        store.Pathway = (store.Pathway || []).filter((p: any) => p.id !== id);
      },
    );
    toast.success(`Removed ${title}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin · Career catalogue"
        title="Pathways & career catalogue"
        description="Curate career pathways synced directly to the Student Career Library and assessment recommendations."
      />

      <SectionCard title="Add new career pathway" description="Published immediately to student exploration tools">
        <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="pw-title">Pathway title</Label>
            <Input id="pw-title" required placeholder="e.g. Agri-Biotech & Food Systems" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pw-cluster">RIASEC cluster</Label>
            <select id="pw-cluster" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={draft.cluster} onChange={(e) => setDraft({ ...draft, cluster: e.target.value })}>
              {["Investigative", "Social", "Artistic", "Enterprising", "Realistic", "Conventional"].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="pw-stream">Stream</Label>
            <select id="pw-stream" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={draft.stream} onChange={(e) => setDraft({ ...draft, stream: e.target.value })}>
              {["Science", "Arts", "Commerce", "Vocational"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="pw-summary">Summary</Label>
            <Input id="pw-summary" placeholder="Key career roles and scope" value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pw-exams">Entrance exams</Label>
            <Input id="pw-exams" placeholder="CUET, ICAR" value={draft.entrance_exams} onChange={(e) => setDraft({ ...draft, entrance_exams: e.target.value })} />
          </div>
          <div className="sm:col-span-3">
            <Button type="submit">
              <Plus className="mr-1.5 h-4 w-4" /> Add pathway
            </Button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title={`Active pathways (${pathways.length})`} description="Visible across student exploration and counsellor guidance">
        <div className="grid gap-3 md:grid-cols-2">
          {pathways.map((p: any) => (
            <div key={p.id} className="flex flex-col justify-between rounded-xl border p-4 text-xs">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Compass className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold">{p.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline">{p.cluster}</Badge>
                    <Badge variant="secondary">{p.stream || "All"}</Badge>
                  </div>
                </div>
                <p className="mt-2 text-muted-foreground">{p.summary}</p>
                {p.subjects && <p className="mt-2 text-[11px]"><strong>Subjects:</strong> {p.subjects}</p>}
                {p.entrance_exams && <p className="mt-0.5 text-[11px]"><strong>Exams:</strong> {p.entrance_exams}</p>}
              </div>
              <div className="mt-3 flex justify-end border-t border-border/70 pt-2">
                <Button size="sm" variant="ghost" className="h-7 text-destructive hover:text-destructive" onClick={() => handleRemove(p.id, p.title)}>
                  <Trash2 className="mr-1 h-3.5 w-3.5" /> Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
