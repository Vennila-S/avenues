"use client";

import { useState } from "react";
import { Building2, Calendar, Database, Layers, MapPin, Plus, Tag } from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

  const [newDistrict, setNewDistrict] = useState({ name: "", code: "" });
  const [newBlock, setNewBlock] = useState({ name: "", district: "East Khasi Hills" });
  const [newInst, setNewInst] = useState({ name: "", district: "East Khasi Hills", block: "Shillong Urban", category: "government" });
  const [newClass, setNewClass] = useState("");
  const [newCategory, setNewCategory] = useState({ label: "", description: "" });
  const [newAcademicYear, setNewAcademicYear] = useState("");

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
        description="Structured master catalogue used across registration forms, M&E verification, group counselling and analytics. Restricted from regular Admin."
      />

      <Tabs defaultValue="institutions" className="space-y-4">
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
            <form onSubmit={addInstitution} className="mb-4 grid gap-2 sm:grid-cols-[1fr_160px_150px_auto]">
              <Input placeholder="Institution name" required value={newInst.name} onChange={(e) => setNewInst({ ...newInst, name: e.target.value })} />
              <Input placeholder="Block" value={newInst.block} onChange={(e) => setNewInst({ ...newInst, block: e.target.value })} />
              <select aria-label="Category" className="h-10 rounded-md border border-input bg-background px-2 text-xs" value={newInst.category} onChange={(e) => setNewInst({ ...newInst, category: e.target.value })}>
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
              <Button type="submit"><Plus className="mr-1 h-4 w-4" /> Add</Button>
            </form>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {master.institutions.map((inst: any) => (
                <div key={inst.id} className="flex items-start justify-between gap-2 rounded-xl border p-3 text-xs">
                  <div>
                    <p className="flex items-center gap-1.5 font-semibold"><Building2 className="h-3.5 w-3.5 text-primary" /> {inst.name}</p>
                    <p className="mt-0.5 text-muted-foreground">{inst.block} · {inst.district}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">{String(inst.category).replaceAll("_", " ")}</Badge>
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
                  <Switch
                    aria-label={`Toggle ${cat.label}`}
                    checked={cat.active !== false}
                    onCheckedChange={(v) => toggleMasterItem("institutionCategories", cat.id, cat.label, v)}
                  />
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
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline">{d.code}</Badge>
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
                  <Badge variant="secondary">{b.institutions} institutions</Badge>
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
                  {ay.active ? (
                    <Badge>Active Cycle</Badge>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setActiveYear(ay.id, ay.label)}>
                      Set Active
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </SectionCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}
