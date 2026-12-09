"use client";

import { Link } from "@/lib/router";
import { PageTitle, RestrictedBlock, btn } from "@/components/client/ui";

/**
 * Deep-link guard for modules outside AVENUES PDF Client role (§6).
 * Mentorship, helpdesk, staffing, equity and governance stay out of Client.
 */
function ClientOutOfScopePage() {
  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Outside Client scope"
        title="This view is not part of the Client role"
        description="Client access is limited to programme dashboards, Registration and Programme Base, participation, assessments, aggregated counselling engagement, impact indicators and permitted reports."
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
