"use client";

import { ShieldCheck } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { Card, CardHead, PageTitle } from "@/components/client/ui";

const CAN = [
  "Review assigned student records and correct permitted information",
  "Manage assigned data-quality issues and record correction reasons",
  "Upload, validate and process permitted student data files",
  "Monitor registration and verification progress",
  "View the Registration Base and the Programme Base",
  "Access permitted assessment and counselling operational information",
  "Manage assigned operational tasks",
  "Generate authorised reports and review permitted change history",
];

const CANNOT = [
  "Create, deactivate or manage user accounts and roles",
  "Modify platform permission structures",
  "Manage district, institution, block or class master data",
  "Configure programme settings or registration rules",
  "Create or configure assessment modules, questions or scoring",
  "Create counsellor accounts or assign students to counsellors",
  "Verify students or add records to the Programme Base",
  "Access unrestricted audit trails or global security settings",
];

function AdminProfilePage() {
  const { dataset } = useAdmin();

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Profile settings"
        title="Profile and permissions"
        description="Your Admin account carries operational permissions only. Anything outside this list belongs to the Super Admin."
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <CardHead eyebrow="Account" title={dataset.admin.name} description={dataset.admin.email} />
          <div className="space-y-1.5 px-4 py-3 text-[11.5px]">
            <p>
              <span className="text-muted-foreground">Role: </span>
              <span className="font-medium">Admin · operational</span>
            </p>
            <p>
              <span className="text-muted-foreground">Assigned scope: </span>
              <span className="font-medium">{dataset.scope.label}</span>
            </p>
            <p>
              <span className="text-muted-foreground">Districts: </span>
              <span className="font-medium">{dataset.scope.districts.join(", ")}</span>
            </p>
            {dataset.scope.blocks.length > 0 && (
              <p>
                <span className="text-muted-foreground">Blocks: </span>
                <span className="font-medium">{dataset.scope.blocks.join(", ")}</span>
              </p>
            )}
            {dataset.scope.institutions.length > 0 && (
              <p>
                <span className="text-muted-foreground">Institutions: </span>
                <span className="font-medium">{dataset.scope.institutions.join(", ")}</span>
              </p>
            )}
          </div>
          <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-snug text-muted-foreground">
            Scope is assigned by the Super Admin. Contact your Super Admin to change it.
          </p>
        </Card>

        <Card>
          <CardHead eyebrow="Permission boundary" title="What this workspace allows" />
          <ul className="space-y-1 px-4 py-3">
            {CAN.map((item) => (
              <li key={item} className="flex gap-2 text-[11.5px]">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <CardHead
          eyebrow="Restricted"
          title="Not available in the Admin workspace"
          description="These actions are restricted to the Super Admin and are not shown anywhere in this workspace."
        />
        <ul className="grid gap-1 px-4 py-3 sm:grid-cols-2">
          {CANNOT.map((item) => (
            <li key={item} className="text-[11.5px] text-muted-foreground">
              • {item}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2 border-t border-border/70 px-4 py-3">
          <a href="/super-admin" className="inline-flex items-center rounded-md border border-border px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground hover:border-primary/40 hover:text-foreground">
            Attempt Super Admin governance access (shows restriction)
          </a>
        </div>
      </Card>
    </div>
  );
}

export default AdminProfilePage;
