"use client";

import { Link } from "@/lib/router";
import { RestrictedBlock, btn } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";

function AdminRestrictedPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin workspace"
        title="Restricted action"
        description="This page needs a permission Super Admin has not granted to your account yet."
      />
      <RestrictedBlock
        title="This action is restricted. Please contact your Super Admin for the required access."
        message="User accounts, roles, master data, programme configuration, assessment modules and counsellor assignments are Super Admin functions."
      />
      <div className="flex justify-center">
        <Link to="/admin" className={btn.outline}>
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}

export default AdminRestrictedPage;
