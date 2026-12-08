const KEY = "avenues.demo.verification";
const STUDENT_KEY = "avenues.demo.student.";

export function readDemoVerification() {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(window.localStorage.getItem(KEY) || "{}"); }
  catch { return {}; }
}

export function saveDemoVerification(studentRef, status) {
  if (typeof window === "undefined" || !studentRef) return;
  const current = readDemoVerification();
  try { window.localStorage.setItem(KEY, JSON.stringify({ ...current, [studentRef]: status })); }
  catch { /* Storage may be disabled; the current screen still works. */ }
}

export function readStudentDemo(email) {
  if (typeof window === "undefined" || !email) return {};
  try { return JSON.parse(window.localStorage.getItem(STUDENT_KEY + email.toLowerCase()) || "{}"); }
  catch { return {}; }
}

export function saveStudentDemo(email, patch) {
  if (typeof window === "undefined" || !email) return {};
  const next = { ...readStudentDemo(email), ...patch };
  try { window.localStorage.setItem(STUDENT_KEY + email.toLowerCase(), JSON.stringify(next)); }
  catch { /* Keep the current screen usable when storage is disabled. */ }
  return next;
}
