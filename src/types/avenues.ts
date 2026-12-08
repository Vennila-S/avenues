export type WorkspaceKey = "student" | "me" | "counsellor" | "admin" | "super_admin" | "client";

export type DemoUser = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  workspace: WorkspaceKey;
  data: {
    workspace: WorkspaceKey;
    demo: boolean;
    password_hint?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
};

export type AuthSession = {
  user: DemoUser | Record<string, unknown> | null;
  error: { type: string; message: string } | null;
};
