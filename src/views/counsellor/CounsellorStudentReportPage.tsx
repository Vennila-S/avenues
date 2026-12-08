"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AssessmentReportSection } from "@/components/counsellor/students/AssessmentReportSection";
import {
  useStudentProfileRecord,
  useStudentProfileRef,
} from "@/components/counsellor/students/StudentProfileChrome";
import { resolveStudentCareerReport } from "@/lib/careerReport";
import { downloadStudentCareerReport } from "@/lib/careerReportPdf";

function CounsellorStudentReportPage() {
  const studentRef = useStudentProfileRef();
  const { student } = useStudentProfileRecord(studentRef);
  const [downloading, setDownloading] = useState(false);

  if (!student) return null;

  const report = resolveStudentCareerReport(student);

  const onDownloadReport = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const filename = await downloadStudentCareerReport({ ...student, career_report: report });
      toast.success(`Downloaded ${filename}`);
    } catch (error) {
      console.error(error);
      toast.error("Could not download the career report. Try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AssessmentReportSection
      student={student}
      report={report}
      downloading={downloading}
      onDownload={onDownloadReport}
    />
  );
}

export default CounsellorStudentReportPage;
