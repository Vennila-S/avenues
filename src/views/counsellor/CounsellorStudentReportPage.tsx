"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { AssessmentReportSection } from "@/components/counsellor/students/AssessmentReportSection";
import { SavedReportsPanel } from "@/components/counsellor/students/SavedReportsPanel";
import {
  useStudentProfileRecord,
  useStudentProfileRef,
} from "@/components/counsellor/students/StudentProfileChrome";
import { resolveStudentCareerReport } from "@/lib/careerReport";
import { downloadStudentCareerReport } from "@/lib/careerReportPdf";
import { originalReportStudent } from "@/lib/editReportPlan";

function CounsellorStudentReportPage() {
  const studentRef = useStudentProfileRef();
  const { student } = useStudentProfileRecord(studentRef);
  const [downloadingOriginal, setDownloadingOriginal] = useState(false);
  const guidanceQ = useCollection(() => base44.entities.GuidanceRecord.list({ sort: "-updated_date", limit: 300 }), []);

  const guidance = useMemo(() => {
    if (!student) return [];
    const ref = student.student_ref || student.id;
    return guidanceQ.items.filter((row) => row.student_ref === ref);
  }, [guidanceQ.items, student]);

  if (!student) return null;

  const originalStudent = originalReportStudent(student);
  const originalReport = resolveStudentCareerReport(originalStudent);

  const onDownloadOriginal = async () => {
    if (downloadingOriginal) return;
    setDownloadingOriginal(true);
    try {
      const filename = await downloadStudentCareerReport(student, { variant: "original" });
      toast.success(`Downloaded ${filename}`);
    } catch (error) {
      console.error(error);
      toast.error("Could not download the original assessment report. Try again.");
    } finally {
      setDownloadingOriginal(false);
    }
  };

  return (
    <div className="space-y-4">
      <SavedReportsPanel student={student} guidance={guidance} />
      <AssessmentReportSection
        student={originalStudent}
        report={originalReport}
        variant="original"
        downloading={downloadingOriginal}
        onDownload={onDownloadOriginal}
        downloadLabel="Download original PDF"
      />
    </div>
  );
}

export default CounsellorStudentReportPage;
