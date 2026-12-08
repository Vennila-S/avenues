/**
 * One-shot helper: extract TanStack route modules into Next.js App Router
 * thin pages + views (cmc-admin-webapp style).
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const routesDir = path.join(root, "src", "routes");
const viewsDir = path.join(root, "src", "views");
const appDir = path.join(root, "src", "app");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function write(file, contents) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, contents, "utf8");
}

/** Map old route file → { appPath, viewPath, viewExport, title, wrap } */
const ROUTE_MAP = [
  // Public auth
  { file: "index.jsx", app: "page.tsx", view: "HomePage.tsx", title: "Sign in · Avenues", kind: "auth-component", importName: "LoginPage", from: "@/components/auth/LoginPage" },
  { file: "login.jsx", app: "login/page.tsx", view: null, title: "Sign in", kind: "auth-component", importName: "LoginPage", from: "@/components/auth/LoginPage" },
  { file: "register.jsx", app: "register/page.tsx", view: null, title: "Register", kind: "auth-component", importName: "RegisterPage", from: "@/components/auth/RegisterPage" },
  { file: "forgot-password.jsx", app: "forgot-password/page.tsx", view: null, title: "Forgot password", kind: "auth-component", importName: "ForgotPasswordPage", from: "@/components/auth/ForgotPasswordPage" },
  { file: "reset-password.jsx", app: "reset-password/page.tsx", view: null, title: "Reset password", kind: "auth-component", importName: "ResetPasswordPage", from: "@/components/auth/ResetPasswordPage" },
  { file: "mfa.jsx", app: "mfa/page.tsx", view: null, title: "Two-factor authentication", kind: "auth-component", importName: "MfaPage", from: "@/components/auth/MfaPage" },

  // Authed workspace (AppShell via (shell) layout)
  { file: "_authed/dashboard.jsx", app: "(authed)/(shell)/dashboard/page.tsx", view: "DashboardPage.tsx", title: "Dashboard", kind: "extract" },
  { file: "_authed/me.jsx", app: "(authed)/(shell)/me/page.tsx", view: "MePage.tsx", title: "Profile", kind: "extract" },
  { file: "_authed/student.jsx", app: "(authed)/(shell)/student/page.tsx", view: "StudentHomePage.tsx", title: "Student", kind: "extract" },
  { file: "_authed/students.$studentId.jsx", app: "(authed)/(shell)/students/[studentId]/page.tsx", view: "StudentDetailPage.tsx", title: "Student", kind: "extract" },
  { file: "_authed/super-admin.jsx", app: "(authed)/(shell)/super-admin/page.tsx", view: "SuperAdminPage.tsx", title: "Super Admin", kind: "extract" },

  // Admin
  { file: "_portal/admin.index.jsx", app: "(authed)/admin/page.tsx", view: "admin/AdminOverviewPage.tsx", title: "Operations overview · Admin · EKH-IYEP", kind: "extract", stripShell: "AdminShell" },
  { file: "_portal/admin.profile.jsx", app: "(authed)/admin/profile/page.tsx", view: "admin/AdminProfilePage.tsx", title: "Profile · Admin", kind: "extract", stripShell: "AdminShell" },
  { file: "_portal/admin.records.jsx", app: "(authed)/admin/records/page.tsx", view: "admin/AdminRecordsPage.tsx", title: "Permitted records · Admin · EKH-IYEP", kind: "extract", stripShell: "AdminShell" },
  { file: "_portal/admin.registration.jsx", app: "(authed)/admin/registration/page.tsx", view: "admin/AdminRegistrationPage.tsx", title: "Registration · Admin", kind: "extract", stripShell: "AdminShell" },
  { file: "_portal/admin.reports.jsx", app: "(authed)/admin/reports/page.tsx", view: "admin/AdminReportsPage.tsx", title: "Reports · Admin", kind: "extract", stripShell: "AdminShell" },
  { file: "_portal/admin.restricted.jsx", app: "(authed)/admin/restricted/page.tsx", view: "admin/AdminRestrictedPage.tsx", title: "Restricted · Admin", kind: "extract", stripShell: "AdminShell" },
  { file: "_portal/admin.students.jsx", app: "(authed)/admin/students/page.tsx", view: "admin/AdminStudentsPage.tsx", title: "Student records · Admin · EKH-IYEP", kind: "extract", stripShell: "AdminShell" },
  { file: "_portal/admin.uploads.jsx", app: "(authed)/admin/uploads/page.tsx", view: "admin/AdminUploadsPage.tsx", title: "Bulk uploads · Admin", kind: "extract", stripShell: "AdminShell" },

  // Client
  { file: "_portal/client.index.jsx", app: "(authed)/client/page.tsx", view: "client/ClientOverviewPage.tsx", title: "Client portal", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.assessments.jsx", app: "(authed)/client/assessments/page.tsx", view: "client/ClientAssessmentsPage.tsx", title: "Assessments", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.counselling.jsx", app: "(authed)/client/counselling/page.tsx", view: "client/ClientCounsellingPage.tsx", title: "Counselling", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.coverage.jsx", app: "(authed)/client/coverage/page.tsx", view: "client/ClientCoveragePage.tsx", title: "Coverage", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.demographics.jsx", app: "(authed)/client/demographics/page.tsx", view: "client/ClientDemographicsPage.tsx", title: "Demographics", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.equity.jsx", app: "(authed)/client/equity/page.tsx", view: "client/ClientEquityPage.tsx", title: "Equity", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.governance.jsx", app: "(authed)/client/governance/page.tsx", view: "client/ClientGovernancePage.tsx", title: "Governance", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.helpdesk.jsx", app: "(authed)/client/helpdesk/page.tsx", view: "client/ClientHelpdeskPage.tsx", title: "Helpdesk", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.impact.jsx", app: "(authed)/client/impact/page.tsx", view: "client/ClientImpactPage.tsx", title: "Impact", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.mentorship.jsx", app: "(authed)/client/mentorship/page.tsx", view: "client/ClientMentorshipPage.tsx", title: "Mentorship", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.profile.jsx", app: "(authed)/client/profile/page.tsx", view: "client/ClientProfilePage.tsx", title: "Profile", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.profiles.jsx", app: "(authed)/client/profiles/page.tsx", view: "client/ClientProfilesPage.tsx", title: "Profiles", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.registration.jsx", app: "(authed)/client/registration/page.tsx", view: "client/ClientRegistrationPage.tsx", title: "Registration", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.report-preview.jsx", app: "(authed)/client/report-preview/page.tsx", view: "client/ClientReportPreviewPage.tsx", title: "Report preview", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.reports.jsx", app: "(authed)/client/reports/page.tsx", view: "client/ClientReportsPage.tsx", title: "Reports", kind: "extract", stripShell: "ClientShell" },
  { file: "_portal/client.staffing.jsx", app: "(authed)/client/staffing/page.tsx", view: "client/ClientStaffingPage.tsx", title: "Staffing", kind: "extract", stripShell: "ClientShell" },

  // Counsellor
  { file: "_portal/counsellor.index.jsx", app: "(authed)/counsellor/page.tsx", view: "counsellor/CounsellorOverviewPage.tsx", title: "Counsellor portal", kind: "extract", stripShell: "CounsellorShell" },
  { file: "_portal/counsellor.followups.jsx", app: "(authed)/counsellor/followups/page.tsx", view: "counsellor/CounsellorFollowupsPage.tsx", title: "Follow-ups", kind: "extract", stripShell: "CounsellorShell" },
  { file: "_portal/counsellor.reports.jsx", app: "(authed)/counsellor/reports/page.tsx", view: "counsellor/CounsellorReportsPage.tsx", title: "Reports", kind: "extract", stripShell: "CounsellorShell" },
  { file: "_portal/counsellor.counselling.index.jsx", app: "(authed)/counsellor/counselling/page.tsx", view: "counsellor/CounsellorCounsellingPage.tsx", title: "Counselling", kind: "extract", stripShell: "CounsellorShell" },
  { file: "_portal/counsellor.counselling.$requestId.jsx", app: "(authed)/counsellor/counselling/[requestId]/page.tsx", view: "counsellor/CounsellorCounsellingDetailPage.tsx", title: "Counselling request", kind: "extract", stripShell: "CounsellorShell" },
  { file: "_portal/counsellor.groups.index.jsx", app: "(authed)/counsellor/groups/page.tsx", view: "counsellor/CounsellorGroupsPage.tsx", title: "Groups", kind: "extract", stripShell: "CounsellorShell" },
  { file: "_portal/counsellor.groups.new.jsx", app: "(authed)/counsellor/groups/new/page.tsx", view: "counsellor/CounsellorGroupsNewPage.tsx", title: "New group", kind: "extract", stripShell: "CounsellorShell" },
  { file: "_portal/counsellor.groups.$groupId.jsx", app: "(authed)/counsellor/groups/[groupId]/page.tsx", view: "counsellor/CounsellorGroupDetailPage.tsx", title: "Group", kind: "extract", stripShell: "CounsellorShell" },
  { file: "_portal/counsellor.guidance.index.jsx", app: "(authed)/counsellor/guidance/page.tsx", view: "counsellor/CounsellorGuidancePage.tsx", title: "Guidance", kind: "extract", stripShell: "CounsellorShell" },
  { file: "_portal/counsellor.guidance.$studentRef.jsx", app: "(authed)/counsellor/guidance/[studentRef]/page.tsx", view: "counsellor/CounsellorGuidanceDetailPage.tsx", title: "Guidance", kind: "extract", stripShell: "CounsellorShell" },
  { file: "_portal/counsellor.students.index.jsx", app: "(authed)/counsellor/students/page.tsx", view: "counsellor/CounsellorStudentsPage.tsx", title: "Students", kind: "extract", stripShell: "CounsellorShell" },
  { file: "_portal/counsellor.students.$studentRef.jsx", app: "(authed)/counsellor/students/[studentRef]/page.tsx", view: "counsellor/CounsellorStudentDetailPage.tsx", title: "Student", kind: "extract", stripShell: "CounsellorShell" },
];

function rewriteRouterImports(source) {
  let out = source;
  // Drop createFileRoute / Outlet-only imports; rewrite the rest.
  out = out.replace(
    /import\s*\{([^}]+)\}\s*from\s*["']@tanstack\/react-router["'];?\s*/g,
    (_m, inner) => {
      const names = inner
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .filter((n) => !["createFileRoute", "Outlet", "redirect"].includes(n.split(/\s+as\s+/)[0]));
      if (!names.length) return "";
      const mapped = names.map((n) => {
        if (n === "useParams") return null; // from next/navigation
        return n;
      }).filter(Boolean);
      const needsNextParams = names.some((n) => n === "useParams" || n.startsWith("useParams "));
      let result = "";
      if (mapped.length) result += `import { ${mapped.join(", ")} } from "@/lib/router";\n`;
      if (needsNextParams) result += `import { useParams } from "next/navigation";\n`;
      return result;
    },
  );

  // Route.useSearch / Route.useNavigate / Route.useParams
  if (out.includes("Route.useSearch") || out.includes("Route.useNavigate") || out.includes("Route.useParams")) {
    if (!out.includes('from "@/lib/router"') && (out.includes("Route.useSearch") || out.includes("Route.useNavigate"))) {
      const extras = [];
      if (out.includes("Route.useSearch")) extras.push("useSearch");
      if (out.includes("Route.useNavigate")) extras.push("useNavigate");
      out = `import { ${extras.join(", ")} } from "@/lib/router";\n` + out;
    }
    if (out.includes("Route.useParams") && !out.includes('from "next/navigation"')) {
      out = `import { useParams } from "next/navigation";\n` + out;
    }
    out = out.replace(/Route\.useSearch\(\)/g, "useSearch()");
    out = out.replace(/Route\.useNavigate\(\)/g, "useNavigate()");
    out = out.replace(/const \{([^}]+)\} = Route\.useParams\(\)/g, "const { $1 } = useParams()");
    out = out.replace(/Route\.useParams\(\)/g, "useParams()");
  }

  // Remove export const Route = createFileRoute(...)({ ... });
  out = out.replace(/export const Route = createFileRoute\([^)]*\)\(\{[\s\S]*?\}\);\s*/g, "");

  return out;
}

function stripShellWrapper(source, shellName) {
  if (!shellName) return source;
  // Remove import of shell if present (layout provides it)
  const importRe = new RegExp(`import\\s*\\{\\s*${shellName}\\s*\\}\\s*from\\s*["'][^"']+["'];?\\s*`, "g");
  let out = source.replace(importRe, "");

  // Pattern: return ( <Shell> ... </Shell> );  — unwrap common route wrappers
  const wrapRe = new RegExp(
    `function\\s+(\\w+)\\s*\\(\\s*\\)\\s*\\{\\s*return\\s*\\(\\s*<${shellName}>\\s*<(\\w+)\\s*/>\\s*</${shellName}>\\s*\\);\\s*\\}`,
    "g",
  );
  out = out.replace(wrapRe, (_m, _routeName, inner) => {
    // Re-export the inner page as default-ish: rename later
    return `function ${_routeName}() {\n  return <${inner} />;\n}`;
  });

  // Also handle ClientProvider + ClientShell combo leftover imports cleaned by layouts
  out = out.replace(/import\s*\{\s*ClientProvider\s*\}\s*from\s*["'][^"']+["'];?\s*/g, "");
  return out;
}

function findDefaultExportCandidate(source) {
  const fns = [...source.matchAll(/function\s+(\w+)\s*\(/g)].map((m) => m[1]);
  // Prefer *Page, then *Route, then last function
  const page = fns.find((n) => /Page$/.test(n));
  if (page) return page;
  const route = fns.find((n) => /Route$/.test(n));
  if (route) return route;
  return fns[fns.length - 1] || "Page";
}

function toClientView(source, viewExportName, stripShell) {
  let out = rewriteRouterImports(source);
  out = stripShellWrapper(out, stripShell);

  // Drop unused createFileRoute leftover if any
  out = out.replace(/import\s*\{\s*createFileRoute[^}]*\}\s*from\s*["']@tanstack\/react-router["'];?\s*/g, "");

  const candidate = findDefaultExportCandidate(out);
  if (!out.includes(`export default`) && !out.includes(`export function ${viewExportName}`)) {
    // Rename candidate to viewExportName if needed and export default
    if (candidate !== viewExportName) {
      out = out.replace(new RegExp(`function\\s+${candidate}\\s*\\(`, "g"), `function ${viewExportName}(`);
    }
    out += `\n\nexport default ${viewExportName};\n`;
  } else if (!out.includes("export default")) {
    out += `\n\nexport default ${viewExportName};\n`;
  }

  if (!out.trimStart().startsWith('"use client"') && !out.trimStart().startsWith("'use client'")) {
    out = `"use client";\n\n${out}`;
  }

  // Clean double blank lines
  out = out.replace(/\n{3,}/g, "\n\n");
  return out;
}

function thinPage({ viewImport, title, importName }) {
  if (viewImport) {
    return `import ${importName || "PageView"} from "${viewImport}";

export const dynamic = "force-dynamic";

export const metadata = {
  title: ${JSON.stringify(title)},
};

export default function Page() {
  return <${importName || "PageView"} />;
}
`;
  }
  return "";
}

function authThinPage({ from, importName, title }) {
  return `import { ${importName} } from "${from}";

export const dynamic = "force-dynamic";

export const metadata = {
  title: ${JSON.stringify(title)},
};

export default function Page() {
  return <${importName} />;
}
`;
}

// Layouts
const authedLayout = `"use client";

import type { ReactNode } from "react";
import { AuthGateClient } from "@/components/auth/AuthGateClient";

export default function AuthedLayout({ children }: { children: ReactNode }) {
  return <AuthGateClient>{children}</AuthGateClient>;
}
`;

const adminLayout = `"use client";

import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
`;

const clientLayout = `"use client";

import type { ReactNode } from "react";
import { ClientProvider } from "@/components/client/ClientProvider";
import { ClientShell } from "@/components/client/ClientShell";

export default function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <ClientProvider>
      <ClientShell>{children}</ClientShell>
    </ClientProvider>
  );
}
`;

const counsellorLayout = `"use client";

import type { ReactNode } from "react";
import { CounsellorShell } from "@/components/counsellor/CounsellorShell";

export default function CounsellorLayout({ children }: { children: ReactNode }) {
  return <CounsellorShell>{children}</CounsellorShell>;
}
`;

const shellLayout = `"use client";

import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";

export default function ShellLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
`;

const rootLayout = `import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Avenues · Learning and career guidance",
  description:
    "Psychometric assessment, one-on-one counselling and live programme insight — one shared record for every student across Meghalaya.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300..700&family=Inter+Tight:wght@400..700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased" data-react-root="true">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
`;

const notFound = `import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-heading text-2xl font-semibold">Page not found</h1>
      <p className="max-w-md text-sm text-muted-foreground">That link does not match a page in this app.</p>
      <Button asChild>
        <Link href="/">Start over</Link>
      </Button>
    </div>
  );
}
`;

function main() {
  // Copy CSS
  const cssSrc = path.join(root, "src", "index.css");
  write(path.join(appDir, "globals.css"), fs.readFileSync(cssSrc, "utf8"));
  write(path.join(appDir, "layout.tsx"), rootLayout);
  write(path.join(appDir, "not-found.tsx"), notFound);
  write(path.join(appDir, "(authed)", "layout.tsx"), authedLayout);
  write(path.join(appDir, "(authed)", "(shell)", "layout.tsx"), shellLayout);
  write(path.join(appDir, "(authed)", "admin", "layout.tsx"), adminLayout);
  write(path.join(appDir, "(authed)", "client", "layout.tsx"), clientLayout);
  write(path.join(appDir, "(authed)", "counsellor", "layout.tsx"), counsellorLayout);

  for (const entry of ROUTE_MAP) {
    if (entry.kind === "auth-component") {
      write(path.join(appDir, entry.app), authThinPage(entry));
      continue;
    }

    const routeFile = path.join(routesDir, entry.file);
    if (!fs.existsSync(routeFile)) {
      console.warn("Missing route:", entry.file);
      continue;
    }
    const raw = fs.readFileSync(routeFile, "utf8");
    const viewName = path.basename(entry.view, path.extname(entry.view));
    const viewSource = toClientView(raw, viewName, entry.stripShell);
    write(path.join(viewsDir, entry.view), viewSource);

    const viewImport = `@/views/${entry.view.replace(/\.tsx$/, "")}`;
    write(
      path.join(appDir, entry.app),
      thinPage({ viewImport, title: entry.title, importName: viewName }),
    );
  }

  console.log(`Migrated ${ROUTE_MAP.length} routes into src/app + src/views`);
}

main();
