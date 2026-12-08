"use client";

import { useRef } from "react";
import { UploadCloud } from "lucide-react";
import { UploadKpis } from "@/components/admin/uploads/UploadKpis";
import { UploadWizard } from "@/components/admin/uploads/UploadWizard";
import { BatchHistory } from "@/components/admin/uploads/BatchHistory";
import { Card, CardHead, PageTitle, btn } from "@/components/client/ui";

function AdminUploadsPage() {
  const wizardRef = useRef(null);

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Bulk uploads & data compilation"
        title="Student data uploads"
        description="Compile student records from Excel or CSV. Every row is validated against programme master data before anything is written."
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

      <UploadKpis />

      <div ref={wizardRef}>
        <Card>
          <CardHead
            eyebrow="New import"
            title="Upload, map, validate and confirm"
            description="Only valid rows are imported. Duplicate references are skipped and reported; nothing is overwritten."
          />
          <div className="px-4 py-3.5">
            <UploadWizard />
          </div>
        </Card>
      </div>

      <BatchHistory />
    </div>
  );
}

export default AdminUploadsPage;
