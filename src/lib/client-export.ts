// Download helpers for the Client Portal. Every file is generated from the same
// filtered model that renders the dashboards, so exports always reconcile.

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function csvCell(value) {
  const text = value == null ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function csvRow(values) {
  return values.map(csvCell).join(",");
}

function safeName(value) {
  return String(value || "report")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase()
    .slice(0, 70);
}

export function downloadCsv(reportName, annexure, meta) {
  const lines = [];
  meta.forEach(([label, value]) => lines.push(csvRow([label, value])));
  lines.push("");
  lines.push(csvRow(annexure.columns.map((column) => column.label)));
  annexure.rows.forEach((row) =>
    lines.push(csvRow(annexure.columns.map((column) => row[column.key] ?? ""))),
  );
  const blob = new Blob([`\ufeff${lines.join("\r\n")}`], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, `${safeName(reportName)}-${safeName(annexure.name)}.csv`);
}

function xmlEscape(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function downloadExcel(reportName, annexure, meta) {
  const cell = (value) => {
    const numeric = typeof value === "number" && Number.isFinite(value);
    return `<Cell><Data ss:Type="${numeric ? "Number" : "String"}">${xmlEscape(value)}</Data></Cell>`;
  };
  const rowsXml = [];
  meta.forEach(([label, value]) => rowsXml.push(`<Row>${cell(label)}${cell(value)}</Row>`));
  if (meta.length) rowsXml.push("<Row/>");
  rowsXml.push(`<Row>${annexure.columns.map((column) => `<Cell><Data ss:Type="String">${xmlEscape(column.label)}</Data></Cell>`).join("")}</Row>`);
  annexure.rows.forEach((row) => {
    rowsXml.push(`<Row>${annexure.columns.map((column) => cell(row[column.key] ?? "")).join("")}</Row>`);
  });

  const xml = `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="${xmlEscape(annexure.name).slice(0, 28)}"><Table>${rowsXml.join("")}</Table></Worksheet>
</Workbook>`;

  const blob = new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8" });
  triggerDownload(blob, `${safeName(reportName)}-${safeName(annexure.name)}.xls`);
}

// One workbook, one worksheet per annexure — the report and its supporting data
// travel together as a single file.
export function downloadWorkbook(reportName, annexures, metaFor) {
  const sheet = (name, annexure, meta) => {
    const cell = (value) => {
      const numeric = typeof value === "number" && Number.isFinite(value);
      return `<Cell><Data ss:Type="${numeric ? "Number" : "String"}">${xmlEscape(value)}</Data></Cell>`;
    };
    const rows = [];
    meta.forEach(([label, value]) => rows.push(`<Row>${cell(label)}${cell(value)}</Row>`));
    rows.push("<Row/>");
    rows.push(
      `<Row>${annexure.columns
        .map((column) => `<Cell><Data ss:Type="String">${xmlEscape(column.label)}</Data></Cell>`)
        .join("")}</Row>`,
    );
    annexure.rows.forEach((row) => {
      rows.push(`<Row>${annexure.columns.map((column) => cell(row[column.key] ?? "")).join("")}</Row>`);
    });
    return `<Worksheet ss:Name="${xmlEscape(name).slice(0, 28)}"><Table>${rows.join("")}</Table></Worksheet>`;
  };

  const sheets = annexures.map((annexure, index) =>
    sheet(`${index + 1}. ${annexure.name}`, annexure, metaFor(annexure)),
  );

  const xml = `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
${sheets.join("")}
</Workbook>`;

  triggerDownload(
    new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8" }),
    `${safeName(reportName)}-annexures.xls`,
  );
}

// Metadata sheet for the report package: period, filters, scope, calculation
// basis and the column definitions of every annexure.
export function downloadMetadata(report, annexures, model, filtersText) {
  const payload = {
    report: report.name,
    reportId: report.key,
    generatedAt: new Date().toISOString(),
    reportingPeriod: model.meta.period.label,
    appliedFilters: filtersText,
    geographicalScope: (model.scope.districts || []).join(", ") || "East Khasi Hills District",
    institutionScope: model.options?.institutions?.length
      ? `${model.options.institutions.length} institutions in scope`
      : "All permitted institutions",
    recordCount: model.registration.base,
    dataSource: "EKH-IYEP programme records",
    dataRefreshedAt: model.meta.generatedAt,
    calculationBasis: model.meta.basis,
    annexures: annexures.map((annexure) => ({
      name: annexure.name,
      description: annexure.description,
      level: annexure.level,
      records: annexure.rows.length,
      columns: annexure.columns.map((column) => ({ key: column.key, label: column.label })),
    })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  triggerDownload(blob, `${safeName(report.name)}-metadata.json`);
}

export function annexureMeta(report, annexure, model) {
  return [
    ["Report name", report.name],
    ["Data annexure", annexure.name],
    ["Reporting period", model.meta.period.label],
    ["Applied filters", report.filtersSummary || "All programme records"],
    ["Generation date", new Date().toLocaleString("en-IN", { hour12: false })],
    ["Data source", "EKH-IYEP programme dataset — registrations, verification, assessment, counselling and guidance records"],
    ["Aggregation level", annexure.level],
    ["Record count", annexure.rows.length],
    ["Confidentiality", "Aggregate programme data only. No counselling notes, raw assessment responses or personal identifiers."],
  ];
}