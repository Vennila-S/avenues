"use client";

import { AdminRbacGate } from "@/components/admin/AdminRbacGate";
import { MeProvider } from "@/components/me/MeProvider";
import MeStudentReviewView from "@/views/me/MeStudentReviewView";

/**
 * Delegated Admin review screen. /me/queue/[ref] sits behind MeShell (M&E-only);
 * Admin must stay under /admin/verify/[ref].
 */
export default function AdminStudentReviewPage() {
  return (
    <AdminRbacGate
      resourceKey="me_verification"
      mode="approve"
      title="Review & edit student"
      description="Upload ID documents, edit registration details, verify into Programme Base, or return for correction."
    >
      <MeProvider allowDelegatedAdmin>
        <MeStudentReviewView />
      </MeProvider>
    </AdminRbacGate>
  );
}
