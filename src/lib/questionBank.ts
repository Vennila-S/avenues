import { ASSESSMENT_QUESTIONS, type AssessmentSection, type QuizQuestion } from "@/lib/studentAssessmentEngine";

/** Core assessment languages (always offered for upload / download pickers). */
export const CORE_QUESTION_LANGUAGES = ["English", "Khasi", "Garo", "Hindi"] as const;

export const QUESTION_LANGUAGES = [...CORE_QUESTION_LANGUAGES, "Bengali", "Assamese"] as const;

export type BankQuestion = {
  id: string;
  qNo: number;
  language: string;
  section: AssessmentSection;
  sectionLabel: string;
  dimension: string;
  title: string;
  prompt: string;
  optionA: string;
  aTrait: string;
  aWeight: number;
  optionB: string;
  bTrait: string;
  bWeight: number;
  optionC?: string;
  optionD?: string;
  correctOption?: "A" | "B" | "C" | "D";
  riasecCode?: string;
};

const STORAGE_KEY = "avenues_question_bank_v1";

function quizToBank(q: QuizQuestion, language = "English"): BankQuestion {
  const optA = q.options[0];
  const optB = q.options[1];
  const optC = q.options[2];
  const optD = q.options[3];
  const correctIdx = q.options.findIndex((o) => o.correct);
  const letters = ["A", "B", "C", "D"] as const;
  return {
    id: `${language.toLowerCase()}-q-${q.id}`,
    qNo: q.id,
    language,
    section: q.section,
    sectionLabel: q.sectionLabel,
    dimension: q.dimension,
    title: q.title || "",
    prompt: q.prompt,
    optionA: optA?.text || "",
    aTrait: optA?.trait || "",
    aWeight: optA?.weight ?? 1,
    optionB: optB?.text || "",
    bTrait: optB?.trait || "",
    bWeight: optB?.weight ?? 1,
    optionC: optC?.text || "",
    optionD: optD?.text || "",
    correctOption: correctIdx >= 0 ? letters[correctIdx] : undefined,
    riasecCode: q.section === "riasec" ? q.dimension.slice(0, 1).toUpperCase() : undefined,
  };
}

function readBankStore(): Record<string, BankQuestion[]> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function writeBankStore(store: Record<string, BankQuestion[]>) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function defaultEnglishBank(): BankQuestion[] {
  return ASSESSMENT_QUESTIONS.map((q) => quizToBank(q, "English"));
}

export function getQuestionBankMap(): Record<string, BankQuestion[]> {
  const saved = readBankStore();
  if (saved) return saved;
  return { English: defaultEnglishBank() };
}

export function getAvailableQuestionLanguages(): string[] {
  const map = getQuestionBankMap();
  const nonEmpty = Object.entries(map)
    .filter(([, rows]) => Array.isArray(rows) && rows.length > 0)
    .map(([lang]) => lang);
  return nonEmpty.length > 0 ? nonEmpty : ["English"];
}

export function getAllConfiguredLanguages(): string[] {
  const map = getQuestionBankMap();
  return [...new Set([...QUESTION_LANGUAGES, ...Object.keys(map)])];
}

export function getQuestionsForLanguage(language = "English"): BankQuestion[] {
  const map = getQuestionBankMap();
  if (Object.prototype.hasOwnProperty.call(map, language)) {
    return map[language] || [];
  }
  return language === "English" ? defaultEnglishBank() : [];
}

export function saveQuestionsForLanguage(language: string, rows: BankQuestion[]) {
  const map = { ...getQuestionBankMap() };
  map[language] = [...rows].sort((a, b) => a.qNo - b.qNo);
  writeBankStore(map);
  return map[language];
}

export function upsertBankQuestion(language: string, question: BankQuestion) {
  const current = [...getQuestionsForLanguage(language)];
  const idx = current.findIndex((q) => q.id === question.id);
  const clean = { ...question, language };
  if (idx >= 0) current[idx] = clean;
  else current.push(clean);
  return saveQuestionsForLanguage(language, current);
}

export function deleteBankQuestion(language: string, id: string) {
  const next = getQuestionsForLanguage(language).filter((q) => q.id !== id);
  return saveQuestionsForLanguage(language, next);
}

export function resetQuestionBankToDefault() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

export function toQuizQuestions(language = "English"): QuizQuestion[] {
  const rows = getQuestionsForLanguage(language);
  const source = rows.length ? rows : [];
  return source.map((b, idx) => {
    const qId = b.qNo || idx + 1;
    if (b.section === "riasec") {
      const dim = b.dimension || "Investigative";
      return {
        id: qId,
        section: "riasec",
        sectionLabel: b.sectionLabel || "Part 2 · RIASEC Interests",
        dimension: dim,
        title: b.title || `${dim} Interest`,
        prompt: b.prompt,
        options: [
          { label: "1", text: b.optionA || "Strongly Disagree", trait: dim, weight: 1 },
          { label: "2", text: b.optionB || "Disagree", trait: dim, weight: 2 },
          { label: "3", text: b.optionC || "Neutral", trait: dim, weight: 3 },
          { label: "4", text: b.optionD || "Agree", trait: dim, weight: 4 },
          { label: "5", text: "Strongly Agree", trait: dim, weight: 5 },
        ],
      };
    }
    if (b.section === "aptitude") {
      const code = b.aTrait || b.dimension.slice(0, 2).toUpperCase() || "VA";
      const opts = [
        { label: "A", text: b.optionA || "Option A", trait: code, correct: b.correctOption === "A" },
        { label: "B", text: b.optionB || "Option B", trait: code, correct: b.correctOption === "B" },
        ...(b.optionC ? [{ label: "C", text: b.optionC, trait: code, correct: b.correctOption === "C" }] : []),
        ...(b.optionD ? [{ label: "D", text: b.optionD, trait: code, correct: b.correctOption === "D" }] : []),
      ];
      return {
        id: qId,
        section: "aptitude",
        sectionLabel: b.sectionLabel || "Part 3 · Aptitude Abilities",
        dimension: b.dimension || "Verbal Ability",
        title: b.title,
        prompt: b.prompt,
        options: opts,
      };
    }
    return {
      id: qId,
      section: "multi_dimensional",
      sectionLabel: b.sectionLabel || "Part 1 · Personality, Learning & Motivation",
      dimension: b.dimension || "EI",
      title: b.title,
      prompt: b.prompt,
      options: [
        { label: "A", text: b.optionA, trait: b.aTrait || "E", weight: b.aWeight || 1 },
        { label: "B", text: b.optionB, trait: b.bTrait || "I", weight: b.bWeight || 1 },
      ],
    };
  });
}

const QUESTION_CSV_HEADERS = [
  "Q No.",
  "Language",
  "Type",
  "Dimension",
  "Title",
  "Question Prompt",
  "Option A Text",
  "A Trait",
  "Option B Text",
  "B Trait",
  "Option C Text",
  "Option D Text",
  "Correct Option",
];

function esc(val: unknown) {
  const s = String(val ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadQuestionTemplate(language = "English") {
  const sampleRows = defaultEnglishBank().slice(0, 3).map((q) => ({ ...q, language }));
  const lines = [
    QUESTION_CSV_HEADERS.join(","),
    ...sampleRows.map((q) =>
      [
        q.qNo,
        q.language,
        q.section,
        q.dimension,
        q.title,
        q.prompt,
        q.optionA,
        q.aTrait,
        q.optionB,
        q.bTrait,
        q.optionC || "",
        q.optionD || "",
        q.correctOption || "",
      ]
        .map(esc)
        .join(","),
    ),
  ];
  downloadCsv(`avenues-assessment-questions-${language.toLowerCase()}-template.csv`, lines.join("\n") + "\n");
}

export function exportLanguageQuestionsCsv(language = "English") {
  const rows = getQuestionsForLanguage(language);
  const lines = [
    QUESTION_CSV_HEADERS.join(","),
    ...rows.map((q) =>
      [
        q.qNo,
        q.language,
        q.section,
        q.dimension,
        q.title,
        q.prompt,
        q.optionA,
        q.aTrait,
        q.optionB,
        q.bTrait,
        q.optionC || "",
        q.optionD || "",
        q.correctOption || "",
      ]
        .map(esc)
        .join(","),
    ),
  ];
  downloadCsv(`avenues-assessment-questions-${language.toLowerCase()}.csv`, lines.join("\n") + "\n");
}

function parseCsvMatrix(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cur);
      cur = "";
    } else if (ch === "\n") {
      row.push(cur);
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
      cur = "";
    } else if (ch !== "\r") {
      cur += ch;
    }
  }
  row.push(cur);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export async function parseQuestionBankCsv(
  file: File,
  fallbackLanguage = "English",
): Promise<Record<string, BankQuestion[]>> {
  const text = await file.text();
  const matrix = parseCsvMatrix(text);
  if (matrix.length < 2) return {};

  const headers = matrix[0].map((h) => h.trim().toLowerCase());
  const col = (...names: string[]) => headers.findIndex((h) => names.some((n) => h === n.toLowerCase()));

  const idxQNo = col("q no.", "qno", "q no", "number");
  const idxLang = col("language", "locale", "lang");
  const idxType = col("type", "section", "question type");
  const idxDim = col("dimension", "category", "phase / category");
  const idxTitle = col("title", "question title / text");
  const idxPrompt = col("question prompt", "prompt", "question", "scenario");
  const idxOptA = col("option a text", "option a", "choice a");
  const idxATrait = col("a trait", "a-mbti trait", "trait a");
  const idxOptB = col("option b text", "option b", "choice b");
  const idxBTrait = col("b trait", "b-mbti trait", "trait b");
  const idxOptC = col("option c text", "option c", "choice c");
  const idxOptD = col("option d text", "option d", "choice d");
  const idxCorrect = col("correct option", "correct", "answer");

  const grouped: Record<string, BankQuestion[]> = {};

  for (let i = 1; i < matrix.length; i += 1) {
    const r = matrix[i];
    const prompt = String((idxPrompt >= 0 ? r[idxPrompt] : r[idxTitle]) || "").trim();
    if (!prompt) continue;
    const lang = String((idxLang >= 0 ? r[idxLang] : "") || fallbackLanguage).trim() || fallbackLanguage;
    const rawType = String((idxType >= 0 ? r[idxType] : "") || "multi_dimensional").trim().toLowerCase();
    const section: AssessmentSection = rawType.includes("riasec")
      ? "riasec"
      : rawType.includes("apt")
        ? "aptitude"
        : "multi_dimensional";
    const qNo = Number(idxQNo >= 0 ? r[idxQNo] : i) || i;
    const correctRaw = String((idxCorrect >= 0 ? r[idxCorrect] : "") || "").trim().toUpperCase();
    const correctOption = ["A", "B", "C", "D"].includes(correctRaw) ? (correctRaw as "A" | "B" | "C" | "D") : undefined;

    if (!grouped[lang]) grouped[lang] = [];
    grouped[lang].push({
      id: `${lang.toLowerCase()}-q-${Date.now()}-${i}`,
      qNo,
      language: lang,
      section,
      sectionLabel:
        section === "riasec"
          ? "Part 2 · RIASEC Interests"
          : section === "aptitude"
            ? "Part 3 · Aptitude Abilities"
            : "Part 1 · Personality, Learning & Motivation",
      dimension: String((idxDim >= 0 ? r[idxDim] : "") || (section === "riasec" ? "Investigative" : "EI")).trim(),
      title: String((idxTitle >= 0 ? r[idxTitle] : "") || "").trim(),
      prompt,
      optionA: String((idxOptA >= 0 ? r[idxOptA] : "") || (section === "riasec" ? "Strongly Disagree" : "Option A")).trim(),
      aTrait: String((idxATrait >= 0 ? r[idxATrait] : "") || "E").trim(),
      aWeight: 1,
      optionB: String((idxOptB >= 0 ? r[idxOptB] : "") || (section === "riasec" ? "Disagree" : "Option B")).trim(),
      bTrait: String((idxBTrait >= 0 ? r[idxBTrait] : "") || "I").trim(),
      bWeight: 1,
      optionC: idxOptC >= 0 ? String(r[idxOptC] || "").trim() : "",
      optionD: idxOptD >= 0 ? String(r[idxOptD] || "").trim() : "",
      correctOption,
    });
  }
  return grouped;
}
