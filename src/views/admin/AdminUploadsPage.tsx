"use client";

import { useRef } from "react";
import { UploadCloud } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { UploadKpis } from "@/components/admin/uploads/UploadKpis";
import { UploadWizard } from "@/components/admin/uploads/UploadWizard";
import { BatchHistory } from "@/components/admin/uploads/BatchHistory";
import { Card, CardHead, PageTitle, btn } from "@/components/client/ui";

function AdminUploadsPage() {
  const wizardRef = useRef(null);
  const { dataset, refresh } = useAdmin();

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Bulk uploads & data compilation"
        title="Student data uploads"
        description="Assist with compiling student records from Excel or CSV. Every row is validated against programme master data before anything is written. Verification into the Programme Base stays with M&E."
        actions={
          <button
            type="button"
            onClick={() => wizardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            className={btn.primary}
          >
            <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" /> Upload new file
          </button>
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
            <UploadWizard dataset={dataset} refresh={refresh} uploadedBy="Admin Demo" />
          </div>
        </Card>
      </div>

      <BatchHistory batches={dataset?.batches || []} />
    </div>
  );
}

export default AdminUploadsPage;
