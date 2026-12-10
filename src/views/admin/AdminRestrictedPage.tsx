"use client";

import { Link } from "@/lib/router";
import { PageTitle, RestrictedBlock, btn } from "@/components/client/ui";

function AdminRestrictedPage() {
  return (
    <div className="space-y-4">
      <PageTitle title="Restricted action" />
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
