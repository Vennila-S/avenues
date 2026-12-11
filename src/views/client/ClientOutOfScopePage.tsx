"use client";

import { Link } from "@/lib/router";
import { RestrictedBlock, btn } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";

/**
 * Deep-link guard for modules outside AVENUES PDF Client role (§6).
 * Mentorship, helpdesk, staffing, equity and governance stay out of Client.
 */
function ClientOutOfScopePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Outside Client scope"
        title="This view is not part of the Client role"
        description="This module is outside Client programme access — use the Client navigation for authorised monitoring views only."
      />
      <RestrictedBlock
        title="This information is restricted and is not available under your current programme access permissions"
        message="Profile & career insights, equity, helpdesk, counsellor staffing, mentorship and governance modules are outside the Client role defined for this programme. Use the Client navigation for authorised views only."
      />
      <div className="flex justify-center">
        <Link to="/client" className={btn.outline}>
          Return to programme overview
        </Link>
      </div>
    </div>
  );
}

export default ClientOutOfScopePage;
