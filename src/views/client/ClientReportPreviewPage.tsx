"use client";

import { useSearch } from "@/lib/router";
import { useClient } from "@/components/client/ClientProvider";
import { ReportDocument } from "@/components/client/ReportDocument";
import { reportByKey } from "@/lib/client-reports";

function ClientReportPreviewPage() {
  const { model } = useClient();
  const search = useSearch();
  const report = reportByKey(search.report || "impact");
  return <ReportDocument report={report} model={model} />;
}

export default ClientReportPreviewPage;
