"use client";

import { useRef, useState } from "react";
import { Building2, Calendar, Database, Download, Layers, MapPin, Pencil, Plus, Tag, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type MasterTab = "institutions" | "categories" | "districts" | "blocks" | "classes" | "years";

const MASTER_CSV_SPEC: Record<MasterTab, { label: string; headers: string[]; sample: string[] }> = {
  institutions: {
    label: "Institutions",
    headers: ["Name", "District", "Block", "Category", "Active"],
    sample: ["Shillong Science College", "East Khasi Hills", "Shillong Urban", "government", "true"],
  },
  categories: {
    label: "Institution Categories",
    headers: ["Label", "Code", "Description", "Active"],
    sample: ["Mission Aided", "mission_aided", "Church / Mission-aided institutions", "true"],
  },
  districts: {
    label: "Districts",
    headers: ["Name", "Code", "State", "Active"],
    sample: ["South West Khasi Hills", "SWKH", "Meghalaya", "true"],
  },
  blocks: {
    label: "Blocks",
    headers: ["Name", "District", "Institutions"],
    sample: ["Mawkyrwat", "South West Khasi Hills", "4"],
  },
  classes: {
    label: "Classes",
    headers: ["Class Label"],
    sample: ["Class IX"],
  },
  years: {
    label: "Academic Years",
    headers: ["Label", "Status", "Active"],
    sample: ["2027–28", "upcoming", "false"],
  },
};

function parseSimpleCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  return clean
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((line) => {
      const out: string[] = [];
      let cur = "";
      let q = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (q) {
          if (ch === '"' && line[i + 1] === '"') {
            cur += '"';
            i += 1;
          } else if (ch === '"') q = false;
          else cur += ch;
        } else if (ch === '"') q = true;
        else if (ch === ",") {
          out.push(cur.trim());
          cur = "";
        } else cur += ch;
      }
      out.push(cur.trim());
      return out;
    });
}

function downloadCsvFile(filename: string, headers: string[], rows: string[][]) {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n") + "\n";
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function SuperAdminMasterView() {
  const { sa, mutate } = useSuperAdmin();
  const master = sa.masterData || {
    districts: [],
    blocks: [],
    institutions: [],
    classes: [],
    institutionCategories: [],
    academicYears: [],
  };

  const [activeTab, setActiveTab] = useState<MasterTab>("institutions");
  const [bulkMode, setBulkMode] = useState<"append" | "replace">("append");
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const [newDistrict, setNewDistrict] = useState({ name: "", code: "" });
  const [newBlock, setNewBlock] = useState({ name: "", district: "East Khasi Hills" });
  const [newInst, setNewInst] = useState({ name: "", district: "East Khasi Hills", block: "Shillong Urban", category: "government" });
  const [newClass, setNewClass] = useState("");
  const [newCategory, setNewCategory] = useState({ label: "", description: "" });
  const [newAcademicYear, setNewAcademicYear] = useState("");
  const [editItem, setEditItem] = useState<{ kind: "institution" | "category" | "district" | "block" | "class" | "year"; raw: any } | null>(null);
  const [editDraft, setEditDraft] = useState<any>({});

  function downloadMasterTemplate(tab: MasterTab) {
    const spec = MASTER_CSV_SPEC[tab];
    downloadCsvFile(`avenues-master-${tab}-template.csv`, spec.headers, [spec.sample]);
    toast.success(`Downloaded ${spec.label} CSV template`);
  }

  async function handleMasterBulkCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const matrix = parseSimpleCsv(await file.text());
      if (matrix.length < 2) {
        toast.error("CSV needs a header row and at least 1 data row.");
        return;
      }
      const dataRows = matrix.slice(1);
      const spec = MASTER_CSV_SPEC[activeTab];
      mutate(
        `Bulk uploaded master ${spec.label}`,
        `${dataRows.length} row(s) (${bulkMode})`,
        `Updated ${spec.label} master catalogue from CSV`,
        (state) => {
          const md = state.masterData;
          if (activeTab === "institutions") {
            const parsed = dataRows
              .filter((r) => r[0])
              .map((r, i) => ({
                id: `inst-bulk-${Date.now()}-${i}`,
                name: r[0],
                district: r[1] || "East Khasi Hills",
                block: r[2] || "Shillong Urban",
                category: r[3] || "government",
                active: String(r[4] || "true").toLowerCase() !== "false",
              }));
            md.institutions = bulkMode === "replace" ? parsed : [...md.institutions, ...parsed];
          } else if (activeTab === "categories") {
            const parsed = dataRows
              .filter((r) => r[0])
              .map((r, i) => ({
                id: `cat-bulk-${Date.now()}-${i}`,
                label: r[0],
                code: r[1] || r[0].toLowerCase().replace(/\s+/g, "_"),
                description: r[2] || "Configured institution category",
                active: String(r[3] || "true").toLowerCase() !== "false",
              }));
            md.institutionCategories = bulkMode === "replace" ? parsed : [...(md.institutionCategories || []), ...parsed];
          } else if (activeTab === "districts") {
            const parsed = dataRows
              .filter((r) => r[0])
              .map((r, i) => ({
                id: `dist-bulk-${Date.now()}-${i}`,
                name: r[0],
                code: (r[1] || r[0].slice(0, 3)).toUpperCase(),
                state: r[2] || "Meghalaya",
                active: String(r[3] || "true").toLowerCase() !== "false",
              }));
            md.districts = bulkMode === "replace" ? parsed : [...md.districts, ...parsed];
          } else if (activeTab === "blocks") {
            const parsed = dataRows
              .filter((r) => r[0])
              .map((r, i) => ({
                id: `blk-bulk-${Date.now()}-${i}`,
                name: r[0],
                district: r[1] || "East Khasi Hills",
                institutions: Number(r[2]) || 0,
              }));
            md.blocks = bulkMode === "replace" ? parsed : [...md.blocks, ...parsed];
          } else if (activeTab === "classes") {
            const parsed = dataRows.map((r) => r[0]).filter(Boolean);
            md.classes =
              bulkMode === "replace" ? [...new Set(parsed)] : [...new Set([...(md.classes || []), ...parsed])];
          } else if (activeTab === "years") {
            const parsed = dataRows
              .filter((r) => r[0])
              .map((r, i) => ({
                id: `ay-bulk-${Date.now()}-${i}`,
                label: r[0],
                status: r[1] || "upcoming",
                active: String(r[2] || "false").toLowerCase() === "true",
              }));
            md.academicYears = bulkMode === "replace" ? parsed : [...(md.academicYears || []), ...parsed];
          }
        },
      );
      toast.success(`Imported ${dataRows.length} ${spec.label} row(s) (${bulkMode})`);
    } catch {
      toast.error("Could not read CSV file.");
    }
  }

  function deleteMasterRow(
    collection: "institutions" | "institutionCategories" | "districts" | "blocks" | "classes" | "academicYears",
    targetIdOrLabel: string,
    label: string,
  ) {
    mutate("Removed master data entry", label, `Deleted from ${collection}`, (state) => {
      if (collection === "classes") {
        state.masterData.classes = (state.masterData.classes || []).filter((c: string) => c !== targetIdOrLabel);
      } else {
        state.masterData[collection] = (state.masterData[collection] || []).filter((r: any) => r.id !== targetIdOrLabel);
      }
    });
    toast.success(`Removed ${label}`);
  }

  function openMasterEdit(kind: "institution" | "category" | "district" | "block" | "class" | "year", raw: any) {
    setEditItem({ kind, raw });
    if (kind === "class") {
      setEditDraft({ label: String(raw) });
    } else {
      setEditDraft({ ...raw });
    }
  }

  function saveMasterEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editItem) return;
    const { kind, raw } = editItem;
    if (kind === "institution") {
      mutate("Edited master institution", editDraft.name, `${editDraft.block}, ${editDraft.district} (${editDraft.category})`, (state) => {
        state.masterData.institutions = (state.masterData.institutions || []).map((row: any) =>
          row.id === raw.id ? { ...row, name: editDraft.name, block: editDraft.block, district: editDraft.district, category: editDraft.category } : row,
        );
      });
    } else if (kind === "category") {
      mutate("Edited institution category", editDraft.label, editDraft.description || "", (state) => {
        state.masterData.institutionCategories = (state.masterData.institutionCategories || []).map((row: any) =>
          row.id === raw.id ? { ...row, label: editDraft.label, description: editDraft.description } : row,
        );
      });
    } else if (kind === "district") {
      mutate("Edited master district", editDraft.name, `Code: ${editDraft.code}`, (state) => {
        state.masterData.districts = (state.masterData.districts || []).map((row: any) =>
          row.id === raw.id ? { ...row, name: editDraft.name, code: String(editDraft.code || "").toUpperCase(), state: editDraft.state } : row,
        );
      });
    } else if (kind === "block") {
      mutate("Edited master block", editDraft.name, `District: ${editDraft.district}`, (state) => {
        state.masterData.blocks = (state.masterData.blocks || []).map((row: any) =>
          row.id === raw.id ? { ...row, name: editDraft.name, district: editDraft.district } : row,
        );
      });
    } else if (kind === "class") {
      mutate("Edited class label", `${raw} → ${editDraft.label}`, "Master class catalogue", (state) => {
        state.masterData.classes = (state.masterData.classes || []).map((cls: string) =>
          cls === raw ? String(editDraft.label).trim() : cls,
        );
      });
    } else if (kind === "year") {
      mutate("Edited academic year", editDraft.label, `Status: ${editDraft.status}`, (state) => {
        state.masterData.academicYears = (state.masterData.academicYears || []).map((ay: any) =>
          ay.id === raw.id ? { ...ay, label: editDraft.label, status: editDraft.status } : ay,
        );
      });
    }
    setEditItem(null);
    toast.success("Master data updated & synced across forms");
  }

  const categories = master.institutionCategories || [];
  const academicYears = master.academicYears || [];

  function addDistrict(e: React.FormEvent) {
    e.preventDefault();
    if (!newDistrict.name.trim()) return;
    mutate("Added master district", newDistrict.name, `Code: ${newDistrict.code || "NEW"}`, (state) => {
      state.masterData.districts.push({
        id: `dist-${Date.now()}`,
        name: newDistrict.name.trim(),
        code: (newDistrict.code || newDistrict.name.slice(0, 3)).toUpperCase(),
        state: "Meghalaya",
        active: true,
      });
    });
    setNewDistrict({ name: "", code: "" });
    toast.success("District added to master data");
  }

  function addBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!newBlock.name.trim()) return;
    mutate("Added master block", newBlock.name, `District: ${newBlock.district}`, (state) => {
      state.masterData.blocks.push({
        id: `blk-${Date.now()}`,
        name: newBlock.name.trim(),
        district: newBlock.district,
        institutions: 0,
      });
    });
    setNewBlock({ name: "", district: "East Khasi Hills" });
    toast.success("Block added to master data");
  }

  function addInstitution(e: React.FormEvent) {
    e.preventDefault();
    if (!newInst.name.trim()) return;
    mutate("Added master institution", newInst.name, `${newInst.block}, ${newInst.district}`, (state) => {
      state.masterData.institutions.push({
        id: `inst-${Date.now()}`,
        name: newInst.name.trim(),
        district: newInst.district,
        block: newInst.block,
        category: newInst.category,
        active: true,
      });
    });
    setNewInst({ name: "", district: "East Khasi Hills", block: "Shillong Urban", category: "government" });
    toast.success("Institution added to master data");
  }

  function addClass(e: React.FormEvent) {
    e.preventDefault();
    if (!newClass.trim()) return;
    mutate("Added class / grade", newClass.trim(), "Master class catalogue", (state) => {
      if (!state.masterData.classes.includes(newClass.trim())) {
        state.masterData.classes.push(newClass.trim());
      }
    });
    setNewClass("");
    toast.success("Class / cohort added");
  }

  function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCategory.label.trim()) return;
    const code = newCategory.label.trim().toLowerCase().replace(/\s+/g, "_");
    mutate("Added institution category", newCategory.label.trim(), `Code: ${code}`, (state) => {
      if (!Array.isArray(state.masterData.institutionCategories)) state.masterData.institutionCategories = [];
      state.masterData.institutionCategories.push({
        id: `cat-${Date.now()}`,
        code,
        label: newCategory.label.trim(),
        description: newCategory.description.trim() || "Configured institution category",
        active: true,
      });
    });
    setNewCategory({ label: "", description: "" });
    toast.success("Institution category added");
  }

  function addAcademicYear(e: React.FormEvent) {
    e.preventDefault();
    if (!newAcademicYear.trim()) return;
    mutate("Added academic year", newAcademicYear.trim(), "Master academic year calendar", (state) => {
      if (!Array.isArray(state.masterData.academicYears)) state.masterData.academicYears = [];
      state.masterData.academicYears.push({
        id: `ay-${Date.now()}`,
        label: newAcademicYear.trim(),
        status: "upcoming",
        active: false,
      });
    });
    setNewAcademicYear("");
    toast.success("Academic year added");
  }

  function setActiveYear(id: string, label: string) {
    mutate("Activated academic year", label, `Set active programme year to ${label}`, (state) => {
      state.masterData.academicYears = (state.masterData.academicYears || []).map((ay: any) => ({
        ...ay,
        active: ay.id === id,
        status: ay.id === id ? "active" : ay.status === "active" ? "archived" : ay.status,
      }));
      if (state.programmeSettings) state.programmeSettings.activeAcademicYear = label;
    });
    toast.success(`Active academic year set to ${label}`);
  }

  function toggleMasterItem(collection: "institutions" | "districts" | "institutionCategories", id: string, name: string, active: boolean) {
    mutate("Toggled master data status", name, `${collection}: ${active ? "active" : "inactive"}`, (state) => {
      state.masterData[collection] = (state.masterData[collection] || []).map((row: any) =>
        row.id === id ? { ...row, active } : row,
      );
    });
    toast.success(`${name}: ${active ? "Active" : "Inactive"}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin · Master data"
        title="Districts, blocks, institutions, categories & years"
        description="Upload or add individual Institutions, Districts, Blocks, Classes, Institution Categories & Academic Years. Only active records uploaded here appear in registration dropdowns."
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              aria-label="Bulk upload mode"
              className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              value={bulkMode}
              onChange={(e) => setBulkMode(e.target.value as "append" | "replace")}
            >
              <option value="append">Bulk mode: Append</option>
              <option value="replace">Bulk mode: Replace tab</option>
            </select>
            <Button size="sm" variant="outline" onClick={() => downloadMasterTemplate(activeTab)}>
              <Download className="mr-1 h-3.5 w-3.5" /> {MASTER_CSV_SPEC[activeTab].label} Template
            </Button>
            <input
              ref={bulkInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleMasterBulkCsv}
            />
            <Button size="sm" onClick={() => bulkInputRef.current?.click()}>
              <Upload className="mr-1 h-3.5 w-3.5" /> Bulk upload {MASTER_CSV_SPEC[activeTab].label}
            </Button>
          </div>
        }
      />

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as MasterTab)} className="space-y-4">
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="institutions">Institutions ({master.institutions.length})</TabsTrigger>
          <TabsTrigger value="categories">Institution Categories ({categories.length})</TabsTrigger>
          <TabsTrigger value="districts">Districts ({master.districts.length})</TabsTrigger>
          <TabsTrigger value="blocks">Blocks ({master.blocks.length})</TabsTrigger>
          <TabsTrigger value="classes">Classes ({master.classes.length})</TabsTrigger>
          <TabsTrigger value="years">Academic Years ({academicYears.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="institutions">
          <SectionCard title="Institutions master list" description="Schools and colleges enrolled under EKH-IYEP">
            <form onSubmit={addInstitution} className="mb-4 grid items-end gap-2 sm:grid-cols-[1fr_150px_140px_140px_auto]">
              <div className="space-y-1.5">
                <Label htmlFor="new-inst-name">Institution name</Label>
                <Input id="new-inst-name" placeholder="e.g. Shillong Science College" required value={newInst.name} onChange={(e) => setNewInst({ ...newInst, name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-inst-district">District</Label>
                <select id="new-inst-district" aria-label="District" className="h-10 w-full rounded-md border border-input bg-background px-2 text-xs" value={newInst.district} onChange={(e) => setNewInst({ ...newInst, district: e.target.value })}>
                  {master.districts.map((d: any) => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-inst-block">Block</Label>
                <Input id="new-inst-block" placeholder="e.g. Shillong Urban" value={newInst.block} onChange={(e) => setNewInst({ ...newInst, block: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-inst-category">Category</Label>
                <select id="new-inst-category" aria-label="Category" className="h-10 w-full rounded-md border border-input bg-background px-2 text-xs" value={newInst.category} onChange={(e) => setNewInst({ ...newInst, category: e.target.value })}>
                  {categories.length > 0
                    ? categories.map((c: any) => <option key={c.code} value={c.code}>{c.label}</option>)
                    : (
                      <>
                        <option value="government">Government</option>
                        <option value="government_aided">Govt Aided</option>
                        <option value="private">Private</option>
                      </>
                    )}
                </select>
              </div>
              <Button type="submit"><Plus className="mr-1 h-4 w-4" /> Add</Button>
            </form>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {master.institutions.map((inst: any) => (
                <div key={inst.id} className="flex items-start justify-between gap-2 rounded-xl border p-3 text-xs">
                  <div>
                    <p className="flex items-center gap-1.5 font-semibold"><Building2 className="h-3.5 w-3.5 text-primary" /> {inst.name}</p>
                    <p className="mt-0.5 text-muted-foreground">{inst.block} · {inst.district}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className="capitalize">{String(inst.category).replaceAll("_", " ")}</Badge>
                    <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={`Edit ${inst.name}`} onClick={() => openMasterEdit("institution", inst)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-700" aria-label={`Delete ${inst.name}`} onClick={() => deleteMasterRow("institutions", inst.id, inst.name)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                    <Switch
                      aria-label={`Toggle ${inst.name}`}
                      checked={inst.active !== false}
                      onCheckedChange={(v) => toggleMasterItem("institutions", inst.id, inst.name, v)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="categories">
          <SectionCard title="Institution categories" description="Classification tags used across schools and analytics">
            <form onSubmit={addCategory} className="mb-4 flex flex-wrap gap-2">
              <Input className="max-w-xs" placeholder="Category label (e.g. Mission Aided)" required value={newCategory.label} onChange={(e) => setNewCategory({ ...newCategory, label: e.target.value })} />
              <Input className="max-w-sm" placeholder="Description" value={newCategory.description} onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })} />
              <Button type="submit"><Plus className="mr-1 h-4 w-4" /> Add category</Button>
            </form>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {categories.map((cat: any) => (
                <div key={cat.id} className="flex items-center justify-between gap-2 rounded-xl border p-3 text-xs">
                  <div>
                    <p className="flex items-center gap-1.5 font-semibold"><Tag className="h-3.5 w-3.5 text-primary" /> {cat.label}</p>
                    <p className="mt-0.5 text-muted-foreground">{cat.description || cat.code}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={`Edit ${cat.label}`} onClick={() => openMasterEdit("category", cat)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-700" aria-label={`Delete ${cat.label}`} onClick={() => deleteMasterRow("institutionCategories", cat.id, cat.label)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                    <Switch
                      aria-label={`Toggle ${cat.label}`}
                      checked={cat.active !== false}
                      onCheckedChange={(v) => toggleMasterItem("institutionCategories", cat.id, cat.label, v)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="districts">
          <SectionCard title="Districts" description="Meghalaya programme districts">
            <form onSubmit={addDistrict} className="mb-4 flex flex-wrap gap-2">
              <Input className="max-w-xs" placeholder="District name" required value={newDistrict.name} onChange={(e) => setNewDistrict({ ...newDistrict, name: e.target.value })} />
              <Input className="max-w-[120px]" placeholder="Code (e.g. WJH)" value={newDistrict.code} onChange={(e) => setNewDistrict({ ...newDistrict, code: e.target.value })} />
              <Button type="submit"><Plus className="mr-1 h-4 w-4" /> Add district</Button>
            </form>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {master.districts.map((d: any) => (
                <div key={d.id} className="rounded-xl border p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-semibold"><MapPin className="h-3.5 w-3.5 text-primary" /> {d.name}</span>
                    <div className="flex items-center gap-1">
                      <Badge variant="outline">{d.code}</Badge>
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={`Edit ${d.name}`} onClick={() => openMasterEdit("district", d)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-700" aria-label={`Delete ${d.name}`} onClick={() => deleteMasterRow("districts", d.id, d.name)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      <Switch
                        aria-label={`Toggle ${d.name}`}
                        checked={d.active !== false}
                        onCheckedChange={(v) => toggleMasterItem("districts", d.id, d.name, v)}
                      />
                    </div>
                  </div>
                  <p className="mt-1 text-muted-foreground">{d.state}</p>
                </div>
              ))}
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="blocks">
          <SectionCard title="Blocks" description="Sub-district blocks for geographical group formation">
            <form onSubmit={addBlock} className="mb-4 flex flex-wrap gap-2">
              <Input className="max-w-xs" placeholder="Block name" required value={newBlock.name} onChange={(e) => setNewBlock({ ...newBlock, name: e.target.value })} />
              <select aria-label="District" className="h-10 rounded-md border border-input bg-background px-3 text-xs" value={newBlock.district} onChange={(e) => setNewBlock({ ...newBlock, district: e.target.value })}>
                {master.districts.map((d: any) => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
              <Button type="submit"><Plus className="mr-1 h-4 w-4" /> Add block</Button>
            </form>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {master.blocks.map((b: any) => (
                <div key={b.id} className="flex items-center justify-between rounded-xl border p-3 text-xs">
                  <div>
                    <p className="flex items-center gap-1.5 font-semibold"><Layers className="h-3.5 w-3.5 text-primary" /> {b.name}</p>
                    <p className="text-muted-foreground">{b.district}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="secondary">{b.institutions} institutions</Badge>
                    <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={`Edit ${b.name}`} onClick={() => openMasterEdit("block", b)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-700" aria-label={`Delete ${b.name}`} onClick={() => deleteMasterRow("blocks", b.id, b.name)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="classes">
          <SectionCard title="Classes" description="Eligible school and college class levels">
            <form onSubmit={addClass} className="mb-4 flex flex-wrap gap-2">
              <Input className="max-w-xs" placeholder="e.g. B.Com 1st year" required value={newClass} onChange={(e) => setNewClass(e.target.value)} />
              <Button type="submit"><Plus className="mr-1 h-4 w-4" /> Add class</Button>
            </form>
            <div className="flex flex-wrap gap-2">
              {master.classes.map((cls: string) => (
                <Badge key={cls} variant="outline" className="gap-1.5 px-3 py-1.5 text-xs">
                  <Database className="h-3 w-3 text-primary" /> {cls}
                  <button type="button" aria-label={`Edit ${cls}`} className="ml-1 text-muted-foreground hover:text-foreground" onClick={() => openMasterEdit("class", cls)}>
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button type="button" aria-label={`Delete ${cls}`} className="text-rose-600 hover:text-rose-800" onClick={() => deleteMasterRow("classes", cls, cls)}>
                    <Trash2 className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="years">
          <SectionCard title="Academic years" description="Configure active programme cycle and upcoming cohorts">
            <form onSubmit={addAcademicYear} className="mb-4 flex flex-wrap gap-2">
              <Input className="max-w-xs" placeholder="e.g. 2028–29" required value={newAcademicYear} onChange={(e) => setNewAcademicYear(e.target.value)} />
              <Button type="submit"><Plus className="mr-1 h-4 w-4" /> Add academic year</Button>
            </form>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {academicYears.map((ay: any) => (
                <div key={ay.id} className="flex items-center justify-between rounded-xl border p-3.5 text-xs">
                  <div>
                    <p className="flex items-center gap-1.5 font-semibold"><Calendar className="h-3.5 w-3.5 text-primary" /> {ay.label}</p>
                    <p className="mt-0.5 capitalize text-muted-foreground">Status: {ay.status}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={`Edit ${ay.label}`} onClick={() => openMasterEdit("year", ay)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-700" aria-label={`Delete ${ay.label}`} onClick={() => deleteMasterRow("academicYears", ay.id, ay.label)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                    {ay.active ? (
                      <Badge>Active Cycle</Badge>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => setActiveYear(ay.id, ay.label)}>
                        Set Active
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </TabsContent>
      </Tabs>

      <Dialog open={!!editItem} onOpenChange={(v) => !v && setEditItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit master record</DialogTitle>
            <DialogDescription>Updates reflect immediately in Student Registration, M&amp;E verification and filters.</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveMasterEdit} className="space-y-3">
            {editItem?.kind === "institution" && (
              <>
                <div className="space-y-1.5"><Label>Institution name</Label><Input required value={editDraft.name || ""} onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Block</Label><Input required value={editDraft.block || ""} onChange={(e) => setEditDraft({ ...editDraft, block: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>District</Label><Input required value={editDraft.district || ""} onChange={(e) => setEditDraft({ ...editDraft, district: e.target.value })} /></div>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={editDraft.category || "government"} onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value })}>
                    {categories.map((c: any) => <option key={c.code} value={c.code}>{c.label}</option>)}
                  </select>
                </div>
              </>
            )}
            {editItem?.kind === "category" && (
              <>
                <div className="space-y-1.5"><Label>Category label</Label><Input required value={editDraft.label || ""} onChange={(e) => setEditDraft({ ...editDraft, label: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Description</Label><Input value={editDraft.description || ""} onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })} /></div>
              </>
            )}
            {editItem?.kind === "district" && (
              <>
                <div className="space-y-1.5"><Label>District name</Label><Input required value={editDraft.name || ""} onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Code</Label><Input required value={editDraft.code || ""} onChange={(e) => setEditDraft({ ...editDraft, code: e.target.value })} /></div>
              </>
            )}
            {editItem?.kind === "block" && (
              <>
                <div className="space-y-1.5"><Label>Block name</Label><Input required value={editDraft.name || ""} onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>District</Label><Input required value={editDraft.district || ""} onChange={(e) => setEditDraft({ ...editDraft, district: e.target.value })} /></div>
              </>
            )}
            {editItem?.kind === "class" && (
              <div className="space-y-1.5"><Label>Class label</Label><Input required value={editDraft.label || ""} onChange={(e) => setEditDraft({ ...editDraft, label: e.target.value })} /></div>
            )}
            {editItem?.kind === "year" && (
              <>
                <div className="space-y-1.5"><Label>Academic year label</Label><Input required value={editDraft.label || ""} onChange={(e) => setEditDraft({ ...editDraft, label: e.target.value })} /></div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={editDraft.status || "upcoming"} onChange={(e) => setEditDraft({ ...editDraft, status: e.target.value })}>
                    <option value="active">Active</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </>
            )}
            <DialogFooter>
              <Button type="submit">Save changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
