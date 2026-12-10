/** Report PDF language choices for Meghalaya demo (CMC-style multi-lang download). */
export const REPORT_PDF_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "kha", label: "Khasi" },
  { code: "grt", label: "Garo" },
  { code: "hi", label: "Hindi" },
] as const;

export type ReportPdfLangCode = (typeof REPORT_PDF_LANGUAGES)[number]["code"];

const LABEL_MAP: Record<ReportPdfLangCode, Record<string, string>> = {
  en: {
    title: "AVENUES · INDIVIDUAL STUDENT ASSESSMENT REPORT",
    programme: "East Khasi Hills Integrated Youth Empowerment Programme (EKH-IYEP)",
    snapshot: "CAREER DNA SNAPSHOT",
    languageNote: "Report language: English",
  },
  hi: {
    title: "AVENUES · व्यक्तिगत छात्र मूल्यांकन रिपोर्ट",
    programme: "ईस्ट खासी हिल्स एकीकृत युवा सशक्तिकरण कार्यक्रम (EKH-IYEP)",
    snapshot: "करियर डीएनए स्नैपशॉट",
    languageNote: "रिपोर्ट भाषा: हिंदी · Detail sections remain in English for this demo",
  },
  kha: {
    title: "AVENUES · KA REPORT JONG U/KA STUDENT",
    programme: "East Khasi Hills Integrated Youth Empowerment Programme (EKH-IYEP)",
    snapshot: "CAREER DNA SNAPSHOT",
    languageNote: "Ka ktien jong ka report: Khasi · Detail sections remain in English for this demo",
  },
  grt: {
    title: "AVENUES · STUDENT ASSESSMENT REPORT",
    programme: "East Khasi Hills Integrated Youth Empowerment Programme (EKH-IYEP)",
    snapshot: "CAREER DNA SNAPSHOT",
    languageNote: "Report language: Garo · Detail sections remain in English for this demo",
  },
};

export function normalizeReportLang(value?: string | null): ReportPdfLangCode {
  const raw = String(value || "en").trim().toLowerCase();
  if (raw === "en" || raw === "english") return "en";
  if (raw === "hi" || raw === "hindi") return "hi";
  if (raw === "kha" || raw === "khasi") return "kha";
  if (raw === "grt" || raw === "garo") return "grt";
  const match = REPORT_PDF_LANGUAGES.find((l) => l.label.toLowerCase() === raw);
  return match?.code || "en";
}

export function reportPdfLabels(lang?: string | null) {
  return LABEL_MAP[normalizeReportLang(lang)];
}

export function reportPdfFileSlug(studentName: string, lang?: string | null) {
  const safe = String(studentName || "student")
    .replace(/[^\w.\- ]+/g, "")
    .trim()
    .replace(/\s+/g, "-") || "student";
  return `${safe}.career-report.${normalizeReportLang(lang)}.pdf`;
}

/** Digital literacy suggestions derived from macro vocational tracks / cluster. */
export function digitalLiteracyFromMacro(vocationalTracks: string[] = [], macroKey?: string | null) {
  const digitalHints = [
    "NIELIT O-Level / digital fundamentals",
    "Microsoft Office & Google Workspace productivity",
    "Safe internet, email & cyber-hygiene basics",
    "Canva / basic content creation for portfolios",
  ];
  const fromTracks = vocationalTracks.filter((t) =>
    /digital|nielit|python|ict|ai|computer|it\b|office|cyber/i.test(t),
  );
  if (fromTracks.length) return fromTracks.slice(0, 4);
  if (macroKey === "technology") {
    return [
      "NIELIT O-Level / A-Level & FutureSkills AI tracks",
      "Python / IoT short courses (MSSDS)",
      "Digital portfolio & Git basics",
      "Cyber-hygiene for remote learning",
    ];
  }
  return digitalHints;
}
