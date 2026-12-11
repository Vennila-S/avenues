"use client";

import { AdminRbacGate } from "@/components/admin/AdminRbacGate";
import { MeProvider } from "@/components/me/MeProvider";
import MeBulkRegistrationView from "@/views/me/MeBulkRegistrationView";

/**
 * Delegated Admin entry for M&E bulk student registration.
 * /me/bulk-registration is behind MeShell (M&E-only); Admin must use this route.
 */
export default function AdminBulkRegistrationPage() {
  return (
    <AdminRbacGate
      resourceKey="student_records_create"
      mode="create"
      title="Bulk student registration"
      description="Upload CSV/Excel student rosters into the Registration Base. Records enter Programme Base only after verification."
    >
      <MeProvider allowDelegatedAdmin>
        <MeBulkRegistrationView />
      </MeProvider>
    </AdminRbacGate>
  );
}
