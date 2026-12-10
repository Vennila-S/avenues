export const STUDENT_REG_SAMPLE_CSV = `student_name,email_address,institution,district_name,block_name,institution_category,class_grade,stream,gender,date_of_birth,mobile,paper_submit
Kyrshanlang Marwein,kyrshan.marwein@student.demo,Mylliem Higher Secondary School,East Khasi Hills,Mylliem,government,Class XI,Science,male,2008-03-19,9863011223,no
Banri Khongwir,student@demo.avenues.local,Government Girls Higher Secondary School Shillong,East Khasi Hills,Shillong Urban,government,Class X,General,female,2009-07-12,9810000001,yes
Nida Warjri,nida.warjri@student.demo,Mawphlang Secondary School,East Khasi Hills,Mawphlang,government_aided,Class X,General,female,2009-09-04,9863044556,no`;

/** Parse yes/no paper-submit flags from bulk student upload columns. */
export function parsePaperSubmitFlag(value: unknown): boolean {
  const flag = String(value ?? "no").trim().toLowerCase();
  return ["yes", "y", "true", "1", "paper"].includes(flag);
}

export const STUDENT_REG_FIELDS = [
  { key: "full_name", label: "Full Name *" },
  { key: "email", label: "Email *" },
  { key: "school", label: "Institution *" },
  { key: "district", label: "District *" },
  { key: "block", label: "Block" },
  { key: "institution_category", label: "Inst. Category" },
  { key: "grade", label: "Class / Grade *" },
  { key: "stream", label: "Stream" },
  { key: "gender", label: "Gender" },
  { key: "date_of_birth", label: "Date of Birth" },
  { key: "phone", label: "Phone / Mobile" },
  { key: "paper_submit", label: "Paper submit (yes/no)" },
] as const;

export const STUDENT_REG_TEMPLATE_COLS = [
  { key: "student_name", label: "student_name" },
  { key: "email_address", label: "email_address" },
  { key: "institution", label: "institution" },
  { key: "district_name", label: "district_name" },
  { key: "block_name", label: "block_name" },
  { key: "institution_category", label: "institution_category" },
  { key: "class_grade", label: "class_grade" },
  { key: "stream", label: "stream" },
  { key: "gender", label: "gender" },
  { key: "date_of_birth", label: "date_of_birth" },
  { key: "mobile", label: "mobile" },
  { key: "paper_submit", label: "paper_submit" },
];

export const STUDENT_REG_TEMPLATE_ROWS = [
  {
    student_name: "Kyrshanlang Marwein",
    email_address: "kyrshan.marwein@student.demo",
    institution: "Mylliem Higher Secondary School",
    district_name: "East Khasi Hills",
    block_name: "Mylliem",
    institution_category: "government",
    class_grade: "Class XI",
    stream: "Science",
    gender: "male",
    date_of_birth: "2008-03-19",
    mobile: "9863011223",
    paper_submit: "no",
  },
];

export function autoDetectStudentColumns(headers: string[]) {
  const findCol = (hints: string[]) =>
    headers.find((h) => hints.some((hint) => h.toLowerCase().includes(hint))) || "";
  return {
    full_name: findCol(["full_name", "student_name", "name"]),
    email: findCol(["email"]),
    school: findCol(["school", "institution"]),
    district: findCol(["district"]),
    block: findCol(["block"]),
    institution_category: findCol(["category", "inst_cat"]),
    grade: findCol(["grade", "class"]),
    stream: findCol(["stream"]),
    gender: findCol(["gender", "sex"]),
    date_of_birth: findCol(["dob", "birth", "date_of_birth"]),
    phone: findCol(["phone", "mobile"]),
    paper_submit: findCol(["paper_submit", "paper submit", "papersubmit", "submit_mode"]),
  };
}

export function parseSpreadsheetTextRows(text: string): { headers: string[]; rows: Record<string, string>[] } {
  if (text.trim().startsWith("<") && text.includes("<Row")) {
    const doc = new DOMParser().parseFromString(text, "text/xml");
    const rows = Array.from(doc.getElementsByTagName("Row")).map((r) =>
      Array.from(r.getElementsByTagName("Data")).map((d) => d.textContent?.trim() || ""),
    );
    const nonEmpty = rows.filter((r) => r.some(Boolean));
    if (nonEmpty.length < 2) {
      throw new Error("Excel sheet needs header and student rows.");
    }
    const headers = nonEmpty[0];
    return {
      headers,
      rows: nonEmpty.slice(1).map((cells) => Object.fromEntries(headers.map((h, i) => [h, cells[i] || ""]))),
    };
  }

  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) {
    throw new Error("Spreadsheet needs a header row and at least one student row.");
  }
  const sep = lines[0].includes("\t") ? "\t" : ",";
  const headers = lines[0].split(sep).map((h) => h.trim().replace(/^"|"$/g, ""));
  return {
    headers,
    rows: lines.slice(1).map((line) => {
      const cells = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
      return Object.fromEntries(headers.map((h, i) => [h, cells[i] || ""]));
    }),
  };
}

export async function parseXlsxFileBuffer(buffer: ArrayBuffer): Promise<string[][]> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const dec = new TextDecoder("utf-8");

  async function inflateEntry(compMethod: number, compSlice: Uint8Array): Promise<string> {
    if (compMethod === 0) return dec.decode(compSlice);
    if (compMethod === 8 && typeof DecompressionStream !== "undefined") {
      const ds = new DecompressionStream("deflate-raw");
      const writer = ds.writable.getWriter();
      const safeCopy = new Uint8Array(compSlice.byteLength);
      safeCopy.set(compSlice);
      void writer.write(safeCopy).then(() => writer.close());
      const out = await new Response(ds.readable).arrayBuffer();
      return dec.decode(out);
    }
    throw new Error("Unsupported .xlsx compression method");
  }

  const files = new Map<string, { method: number; data: Uint8Array }>();
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset >= 0) {
    const cdSize = view.getUint32(eocdOffset + 12, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);
    let pos = cdOffset;
    const cdEnd = cdOffset + cdSize;
    while (pos + 46 <= cdEnd && pos + 46 <= bytes.length) {
      if (view.getUint32(pos, true) !== 0x02014b50) break;
      const method = view.getUint16(pos + 10, true);
      const compSize = view.getUint32(pos + 20, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const localOffset = view.getUint32(pos + 42, true);
      const name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      if (localOffset + 30 <= bytes.length && view.getUint32(localOffset, true) === 0x04034b50) {
        const lNameLen = view.getUint16(localOffset + 26, true);
        const lExtraLen = view.getUint16(localOffset + 28, true);
        const dataStart = localOffset + 30 + lNameLen + lExtraLen;
        const dataEnd = dataStart + compSize;
        if (dataEnd <= bytes.length) {
          files.set(name, { method, data: bytes.subarray(dataStart, dataEnd) });
        }
      }
      pos += 46 + nameLen + extraLen + commentLen;
    }
  } else {
    let offset = 0;
    while (offset + 30 < bytes.length) {
      if (view.getUint32(offset, true) !== 0x04034b50) break;
      const method = view.getUint16(offset + 8, true);
      const compSize = view.getUint32(offset + 18, true);
      const nameLen = view.getUint16(offset + 26, true);
      const extraLen = view.getUint16(offset + 28, true);
      const name = dec.decode(bytes.subarray(offset + 30, offset + 30 + nameLen));
      const dataStart = offset + 30 + nameLen + extraLen;
      const dataEnd = dataStart + compSize;
      if (dataEnd <= bytes.length) {
        files.set(name, { method, data: bytes.subarray(dataStart, dataEnd) });
      }
      offset = dataEnd;
    }
  }

  const sheetEntry =
    files.get("xl/worksheets/sheet1.xml") ||
    Array.from(files.entries()).find(([k]) => k.startsWith("xl/worksheets/sheet") && k.endsWith(".xml"))?.[1];
  if (!sheetEntry) throw new Error("No worksheet found inside .xlsx archive");

  let sharedStrings: string[] = [];
  const ssEntry = files.get("xl/sharedStrings.xml");
  if (ssEntry) {
    const ssXml = await inflateEntry(ssEntry.method, ssEntry.data);
    const ssDoc = new DOMParser().parseFromString(ssXml, "text/xml");
    sharedStrings = Array.from(ssDoc.getElementsByTagName("si")).map((si) =>
      Array.from(si.getElementsByTagName("t")).map((t) => t.textContent || "").join(""),
    );
  }

  const sheetXml = await inflateEntry(sheetEntry.method, sheetEntry.data);
  const sheetDoc = new DOMParser().parseFromString(sheetXml, "text/xml");
  const colIdxOf = (ref: string) => {
    const letters = ref.replace(/[^A-Z]/gi, "").toUpperCase();
    let idx = 0;
    for (let i = 0; i < letters.length; i += 1) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return Math.max(0, idx - 1);
  };

  const grid: string[][] = [];
  Array.from(sheetDoc.getElementsByTagName("row")).forEach((rowEl) => {
    const cells: string[] = [];
    Array.from(rowEl.getElementsByTagName("c")).forEach((cEl) => {
      const ref = cEl.getAttribute("r") || "";
      const cIdx = ref ? colIdxOf(ref) : cells.length;
      const type = cEl.getAttribute("t") || "";
      const vText = cEl.getElementsByTagName("v")[0]?.textContent || "";
      const inlineText = cEl.getElementsByTagName("t")[0]?.textContent || "";
      const val =
        type === "s" ? (sharedStrings[Number(vText)] ?? "") : type === "inlineStr" ? inlineText : vText || inlineText;
      cells[cIdx] = String(val).trim();
    });
    if (cells.some(Boolean)) grid.push(cells);
  });
  return grid;
}
