import type { CounsellorContentKind, FieldDef } from "./types";

/** Field shapes mirrored from CMC partner / admin upload templates. */
export const SCHOLARSHIP_FIELDS: FieldDef[] = [
  { key: "scholarshipName", label: "Scholarship Name", excelHeader: "Scholarship Name" },
  { key: "description", label: "Description", excelHeader: "Description" },
  { key: "meritNeedReservation", label: "Merit/Need/Reservation", excelHeader: "Merit/Need/Reservation" },
  { key: "gender", label: "Gender", excelHeader: "Gender" },
  { key: "amount", label: "Amount", excelHeader: "Amount" },
  { key: "dueDate", label: "Due date", excelHeader: "Due date" },
  { key: "category", label: "Category", excelHeader: "Category" },
  { key: "eligibility", label: "Eligibility", excelHeader: "Eligibility" },
  { key: "chance", label: "Chance", excelHeader: "Chance" },
  { key: "documents", label: "Documents", excelHeader: "Documents" },
  { key: "link", label: "Link", excelHeader: "Link" },
];

export const ENTRANCE_FIELDS: FieldDef[] = [
  { key: "state", label: "State", excelHeader: "State" },
  { key: "examName", label: "Exam Name", excelHeader: "Exam Name" },
  { key: "fullFormDescription", label: "Full Form / Description", excelHeader: "Full Form / Description" },
  { key: "level", label: "Level", excelHeader: "Level" },
  { key: "stream", label: "Stream", excelHeader: "Stream" },
  { key: "conductingBody", label: "Conducting Body", excelHeader: "Conducting Body" },
  { key: "testPurposeSummary", label: "What is this test for?", excelHeader: "What is this test for? (Summary)" },
  { key: "tentativeApplicationSchedule", label: "Tentative Application Schedule", excelHeader: "Tentative Application Schedule" },
  { key: "tentativeExamSchedule", label: "Tentative Exam Schedule", excelHeader: "Tentative Exam Schedule" },
  { key: "syllabus", label: "Syllabus", excelHeader: "Syllabus" },
  { key: "breakdown", label: "Breakdown", excelHeader: "Breakdown" },
  { key: "marks", label: "Marks", excelHeader: "Marks" },
  { key: "officialWebsite", label: "Official Website", excelHeader: "Official Website Link" },
  { key: "minimumEligibilityCriteria", label: "Minimum Eligibility Criteria", excelHeader: "Minimum Eligibility Criteria" },
  { key: "examMode", label: "Exam Mode", excelHeader: "Exam Mode" },
  { key: "duration", label: "Duration", excelHeader: "Duration" },
  { key: "approxApplicationFeeGenObc", label: "Approx. Application Fee (Gen/OBC)", excelHeader: "Approx. Application Fee (Gen/OBC)" },
  { key: "tipsForCrackingExam", label: "Tips for cracking exam", excelHeader: "Tips for cracking exam" },
  { key: "suggestionActionPlan", label: "Suggestion action plan", excelHeader: "Suggestion action plan (6-12 Months)" },
];

export const CAREER_FIELDS: FieldDef[] = [
  { key: "clusterName", label: "Cluster Name", excelHeader: "clusterName" },
  { key: "subClusterName", label: "Sub-cluster Name", excelHeader: "subClusterName" },
  { key: "roleName", label: "Role Name", excelHeader: "roleName" },
  { key: "roleShortDescription", label: "Role Short Description", excelHeader: "roleShortDescription" },
  { key: "roleDescription", label: "Role Description", excelHeader: "roleDescription" },
  { key: "occupationType", label: "Occupation Type", excelHeader: "occupationType" },
  { key: "threeRiasecCode", label: "Three RIASEC Code", excelHeader: "threeRiasecCode" },
  { key: "salaryMinInr", label: "Salary Min (INR)", excelHeader: "salaryMinInr" },
  { key: "salaryMaxInr", label: "Salary Max (INR)", excelHeader: "salaryMaxInr" },
  { key: "roleVibe", label: "Role Vibe", excelHeader: "roleVibe" },
  { key: "forYouDescription", label: "For You Description", excelHeader: "forYouDescription" },
  { key: "dailyResponsibilities", label: "Daily Responsibilities", excelHeader: "dailyResponsibilities" },
  { key: "honestTruth", label: "Honest Truth", excelHeader: "honestTruth" },
  { key: "roadMap", label: "Road Map", excelHeader: "roadMap" },
  { key: "commonEntranceExams", label: "Common Entrance Exams", excelHeader: "commonEntranceExams" },
  { key: "topExternalCertifications", label: "Top External Certifications", excelHeader: "topExternalCertifications" },
  { key: "top5Skills", label: "Top 5 Skills", excelHeader: "top5Skills" },
];

export const COLLEGE_FIELDS: FieldDef[] = [
  { key: "collegeName", label: "College Name", excelHeader: "College Name" },
  { key: "abbreviation", label: "Abbreviation", excelHeader: "Abbreviation" },
  { key: "institutionType", label: "Institution Type", excelHeader: "Institution Type" },
  { key: "yearEstablished", label: "Year Established", excelHeader: "Year Established" },
  { key: "naacGrade", label: "NAAC Grade", excelHeader: "NAAC Grade" },
  { key: "nirfRanking", label: "NIRF Ranking", excelHeader: "NIRF Ranking" },
  { key: "state", label: "State", excelHeader: "State" },
  { key: "cityDistrict", label: "City / District", excelHeader: "City / District" },
  { key: "streamsAvailable", label: "Streams Available", excelHeader: "Streams Available" },
  { key: "levelsOffered", label: "Levels Offered", excelHeader: "Levels Offered" },
  { key: "acceptedEntranceExams", label: "Accepted Entrance Exams", excelHeader: "Accepted Entrance Exams" },
  { key: "averageTuitionFees", label: "Average Tuition Fees", excelHeader: "Average Tuition Fees" },
  { key: "overallPlacement", label: "Overall Placement", excelHeader: "Overall Placement" },
  { key: "highestCtc", label: "Highest CTC", excelHeader: "Highest CTC" },
  { key: "averageCtc", label: "Average CTC", excelHeader: "Average CTC" },
  { key: "topRecruiters", label: "Top Recruiters", excelHeader: "Top Recruiters" },
  { key: "keyFacilities", label: "Key Facilities", excelHeader: "Key Facilities" },
  { key: "officialWebsite", label: "Official Website", excelHeader: "Official Website" },
];

export const OVERSEAS_FIELDS: FieldDef[] = [
  { key: "careerCluster", label: "Career Cluster", excelHeader: "Career Cluster" },
  { key: "region", label: "Region", excelHeader: "Region" },
  { key: "country", label: "Country", excelHeader: "Country" },
  { key: "city", label: "City", excelHeader: "City" },
  { key: "universityName", label: "College/University Name", excelHeader: "College/University Name" },
  { key: "qsWorldRank", label: "QS World Rank", excelHeader: "QS World Rank (2026/27)" },
  { key: "annualTuitionUsd", label: "Est. Annual Tuition (USD)", excelHeader: "Est. Annual Tuition (USD)" },
  { key: "totalCostPerYearUsd", label: "Approx. Total Cost Per Year (USD)", excelHeader: "Approx. Total Cost Per Year (USD)" },
  { key: "totalCostPerYearInr", label: "Approx. Total Cost Per Year (INR)", excelHeader: "Approx. Total Cost Per Year (INR)" },
  { key: "scholarshipsFinancialAid", label: "Scholarships & Financial Aid", excelHeader: "Scholarships & Financial Aid" },
  { key: "keyCoursesPrograms", label: "Key Courses & Programs", excelHeader: "Key Courses & Programs Offered" },
  { key: "postStudyWorkVisa", label: "Post-Study Work Visa", excelHeader: "Post-Study Work Visa (PSWV)" },
  { key: "englishProficiency", label: "English Proficiency", excelHeader: "English Proficiency (IELTS/TOEFL/PTE/DET)" },
  { key: "intakesApplicationWindows", label: "Intakes & Application Windows", excelHeader: "Intakes & Application Windows" },
  { key: "specialNoteIndianStudents", label: "Special Note (Indian Students)", excelHeader: "Special Note (For Indian Students)" },
  { key: "collegeWebsite", label: "College Website", excelHeader: "College Website" },
];

export const RESOURCE_FIELDS: FieldDef[] = [
  { key: "title", label: "Title", excelHeader: "Title" },
  { key: "slug", label: "Slug", excelHeader: "Slug" },
  { key: "description", label: "Description", excelHeader: "Description" },
  { key: "editionLine", label: "Edition", excelHeader: "Edition" },
  { key: "category", label: "Category", excelHeader: "Category" },
];

export const CONTENT_KIND_META: Record<
  CounsellorContentKind,
  { title: string; description: string; titleKey: string; fields: FieldDef[]; fileStem: string }
> = {
  scholarship: {
    title: "Scholarships",
    description: "Scholarship details for counselling conversations with students.",
    titleKey: "scholarshipName",
    fields: SCHOLARSHIP_FIELDS,
    fileStem: "scholarship-details",
  },
  entrance: {
    title: "Exam Corner",
    description: "Entrance exam details counsellors use with students.",
    titleKey: "examName",
    fields: ENTRANCE_FIELDS,
    fileStem: "entrance-exams",
  },
  career: {
    title: "Career Library",
    description: "Career clusters, sub-clusters and occupational roles.",
    titleKey: "roleName",
    fields: CAREER_FIELDS,
    fileStem: "career-library",
  },
  college: {
    title: "College Library",
    description: "College details for pathway and admissions guidance.",
    titleKey: "collegeName",
    fields: COLLEGE_FIELDS,
    fileStem: "college-library",
  },
  overseas: {
    title: "Overseas College Library",
    description: "Overseas universities and study-abroad guidance.",
    titleKey: "universityName",
    fields: OVERSEAS_FIELDS,
    fileStem: "overseas-college-library",
  },
  resource: {
    title: "Resources",
    description: "Career landscape guides and intelligence reports.",
    titleKey: "title",
    fields: RESOURCE_FIELDS,
    fileStem: "resources",
  },
};
