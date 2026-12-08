// Client portal permissions. A ClientPermission record narrows what an
// individual client representative may see and download; the defaults below are
// what an authorised client gets when no record exists yet. Nothing here grants
// write access: the Client role is read-only by design.
// Defaults match AVENUES PDF Client role (§6). Governance / finance stay off.
export const DEFAULT_PERMISSIONS = {
  views: {
    overview: true,
    participation: true,
    assessment: true,
    counselling: true,
    impact: true,
    governance: false,
  },
  downloads: {
    pdf: true,
    excel: true,
    csv: true,
    package: true,
    impact: true,
    institution: true,
    assessment: true,
    counsellor: true,
    individual: false,
  },
  finance: false,
  scope: { districts: [], blocks: [], institutions: [] },
};

const listOf = (value) =>
  String(value || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

const flag = (value, fallback) => (typeof value === "boolean" ? value : fallback);

export function normalisePermissions(record, isAdmin = false) {
  if (!record) {
    return {
      ...DEFAULT_PERMISSIONS,
      views: { ...DEFAULT_PERMISSIONS.views },
      downloads: { ...DEFAULT_PERMISSIONS.downloads },
      scope: { districts: [], blocks: [], institutions: [] },
      finance: Boolean(isAdmin),
      source: isAdmin ? "administrator" : "default",
    };
  }
  const d = DEFAULT_PERMISSIONS;
  return {
    views: {
      overview: flag(record.view_overview, d.views.overview),
      participation: flag(record.view_participation, d.views.participation),
      assessment: flag(record.view_assessment, d.views.assessment),
      counselling: flag(record.view_counselling, d.views.counselling),
      impact: flag(record.view_impact, d.views.impact),
      governance: flag(record.view_governance, d.views.governance),
    },
    downloads: {
      pdf: flag(record.download_pdf, d.downloads.pdf),
      excel: flag(record.download_excel, d.downloads.excel),
      csv: flag(record.download_csv, d.downloads.csv),
      package: flag(record.download_package, d.downloads.package),
      impact: flag(record.download_impact, d.downloads.impact),
      institution: flag(record.download_institution, d.downloads.institution),
      assessment: flag(record.download_assessment, d.downloads.assessment),
      counsellor: flag(record.download_counsellor, d.downloads.counsellor),
      individual: flag(record.download_individual, d.downloads.individual),
    },
    // Finance and governance are outside PDF Client §6 even for app admins browsing as Client.
    finance: flag(record.view_finance, d.finance),
    scope: {
      districts: listOf(record.districts),
      blocks: listOf(record.blocks),
      institutions: listOf(record.institutions),
    },
    source: "assigned",
    organisation: record.organisation || "",
  };
}

export function canView(permissions, key) {
  return Boolean(permissions?.views?.[key]);
}

export function canDownload(permissions, key) {
  return Boolean(permissions?.downloads?.[key]);
}

export function scopeLabel(permissions, fallback = "East Khasi Hills District") {
  const districts = permissions?.scope?.districts || [];
  return districts.length ? districts.join(", ") : fallback;
}