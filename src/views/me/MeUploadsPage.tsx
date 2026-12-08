"use client";

import { useRef } from "react";
import { UploadCloud } from "lucide-react";
import { useMe } from "@/components/me/MeProvider";
import { UploadKpis } from "@/components/admin/uploads/UploadKpis";
import { UploadWizard } from "@/components/admin/uploads/UploadWizard";
import { BatchHistory } from "@/components/admin/uploads/BatchHistory";
import { Card, CardHead, PageTitle, btn } from "@/components/client/ui";

function MeUploadsPage() {
  const wizardRef = useRef(null);
  const { dataset, refresh } = useMe();

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Bulk upload"
        title="Student data uploads"
        description="Bulk upload student data through Excel or CSV templates. Valid rows join the Registration Base as submitted registrations. They enter the Programme Base only after M&E verification."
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
            description="Duplicate references are flagged and skipped. Possible name+institution matches are held for review before import."
          />
          <div className="px-4 py-3.5">
            <UploadWizard dataset={dataset} refresh={refresh} uploadedBy="M&E Demo" />
          </div>
        </Card>
      </div>

      <BatchHistory batches={dataset?.batches || []} />
    </div>
  );
}

export default MeUploadsPage;
