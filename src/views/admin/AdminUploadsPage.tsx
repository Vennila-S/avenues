"use client";

import { useRef } from "react";
import { UploadCloud } from "lucide-react";
import { Link } from "@/lib/router";
import { useAdmin } from "@/components/admin/AdminProvider";
import { UploadKpis } from "@/components/admin/uploads/UploadKpis";
import { UploadWizard } from "@/components/admin/uploads/UploadWizard";
import { BatchHistory } from "@/components/admin/uploads/BatchHistory";
import { Card, CardHead, Note, PageTitle, RestrictedBlock, btn } from "@/components/client/ui";
import { useAuth } from "@/lib/AuthContext";
import { hasRbacPermission } from "@/lib/rbac";
import { homePathFor, workspaceOf } from "@/lib/workspaces";

function AdminUploadsPage() {
  const wizardRef = useRef(null);
  const { dataset, refresh } = useAdmin();
  const { user } = useAuth();
  const workspace = workspaceOf(user);
  const canView = hasRbacPermission(workspace, "bulk_import", "view");
  const canImport = hasRbacPermission(workspace, "bulk_import", "import");
  const uploadedBy =
    dataset?.admin?.name || user?.full_name || (workspace === "super_admin" ? "Super Admin" : "Admin");

  if (!canView) {
    return (
      <div className="space-y-4">
        <PageTitle eyebrow="Bulk uploads" title="Bulk uploads" description="Student roster import is outside your current permissions." />
        <RestrictedBlock
          title="This action is restricted. Please contact your Super Admin for the required access."
          message="Bulk uploads follow the same Role & Permissions matrix used for Super Admin inherited Admin operations."
        />
        <div className="flex justify-center">
          <Link to={homePathFor(user)} className={btn.outline}>
            Return to workspace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Bulk uploads"
        title="Bulk uploads"
        description="Assist with compiling student records from Excel or CSV. Every row is validated against programme master data before anything is written. Verification into the Programme Base stays with M&E."
        actions={
          canImport ? (
            <button
              type="button"
              onClick={() => wizardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className={btn.primary}
            >
              <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" /> Upload new file
            </button>
          ) : null
        }
      />

      <UploadKpis batches={dataset?.batches || []} />

      <div ref={wizardRef}>
        <Card>
          <CardHead
            eyebrow="New import"
            title="Upload, map, validate and confirm"
            description="Only valid rows are imported into the Registration Base. Duplicate references are skipped and reported; nothing is overwritten."
          />
          <div className="px-4 py-3.5">
            {canImport ? (
              <UploadWizard dataset={dataset} refresh={refresh} uploadedBy={uploadedBy} />
            ) : (
              <Note tone="caution">
                Bulk student imports are view-only under your current Role &amp; Permissions. Ask a Super Admin to grant
                import access if you need to upload rosters.
              </Note>
            )}
          </div>
        </Card>
      </div>

      <BatchHistory batches={dataset?.batches || []} />
    </div>
  );
}

export default AdminUploadsPage;
