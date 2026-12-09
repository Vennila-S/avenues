import { getMockStore } from "@/lib/mockData";

export type RbacActionMode = "view" | "create" | "edit" | "delete" | "upload" | "approve" | "import" | "export";

export const RBAC_ROLES = [
  { key: "student", label: "Student" },
  { key: "me", label: "M&E" },
  { key: "counsellor", label: "Counsellor" },
  { key: "admin", label: "Admin" },
  { key: "super_admin", label: "Super Admin" },
  { key: "client", label: "Client" },
] as const;

export function getRbacCell(workspace: string, resourceKey: string): string {
  if (workspace === "super_admin") return "Full control";
  const store = getMockStore();
  const matrix = store._superAdmin?.rbacMatrix || [];
  const row = matrix.find((r: any) => r.key === resourceKey);
  if (!row) return "—";
  return String(row[workspace] || "—");
}

export function hasRbacPermission(
  workspace: string | undefined,
  resourceKey: string,
  mode: RbacActionMode = "view",
): boolean {
  const role = workspace || "student";
  if (role === "super_admin") return true;

  const val = getRbacCell(role, resourceKey);
  const lower = val.trim().toLowerCase();
  if (
    !lower ||
    lower === "—" ||
    lower === "none" ||
    lower === "no access" ||
    lower === "restricted" ||
    lower === "blocked"
  ) {
    return false;
  }

  if (mode === "approve") {
    return (
      lower === "approve" ||
      lower === "full control" ||
      lower === "all" ||
      lower === "manage" ||
      lower === "authorised audit"
    );
  }

  if (mode === "delete") {
    return (
      lower === "full control" ||
      lower === "all" ||
      lower === "manage" ||
      lower === "permitted" ||
      lower === "allowed" ||
      lower === "duplicates"
    );
  }

  const readOnlyVal =
    lower === "view" ||
    lower === "view only" ||
    lower === "view status" ||
    lower === "view results" ||
    lower === "view assigned" ||
    lower === "count only" ||
    lower === "aggregate" ||
    lower === "aggregate only" ||
    lower === "filter" ||
    lower === "permitted summary" ||
    lower === "request only";

  if (mode !== "view" && readOnlyVal) {
    return false;
  }

  return true;
}
