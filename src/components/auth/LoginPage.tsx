"use client";

import { useEffect, useState } from "react";
import { Link } from "@/lib/router";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { WorkspaceGrid } from "@/components/auth/WorkspaceGrid";
import { Logo } from "@/components/brand/Logo";
import { AuthError } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { safeReturnTo, returnToSearch } from "@/lib/authReturnTo";
import { WORKSPACE_BY_KEY, setStoredWorkspace } from "@/lib/workspaces";
import { STUDENT_DEMO_SCENARIOS, buildDemoUser, prepareDemoDataForUser, writeDemoSession } from "@/lib/demoAuth";
import { getMockStore } from "@/lib/mockData";

/**
 * Demo role-based sign-in: any username/password opens the workspace
 * matching the selected role (Student, M&E, Counsellor, Admin, …),
 * while respecting active/deactivated status for provisioned accounts.
 */
export function LoginPage() {
  const [returnTo, setReturnTo] = useState("/");
  const [accounts, setAccounts] = useState([]);
  useEffect(() => {
    setReturnTo(safeReturnTo());
    const store = getMockStore();
    setAccounts(store._superAdmin?.accounts || []);
  }, []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("student");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      if (!WORKSPACE_BY_KEY[role]) {
        setError("Pick a role to continue.");
        setBusy(false);
        return;
      }

      const trimmedEmail = email.trim().toLowerCase();
      const matchedAccount = accounts.find(
        (acc) => String(acc.email || "").toLowerCase() === trimmedEmail && acc.workspace === role,
      ) || accounts.find((acc) => String(acc.email || "").toLowerCase() === trimmedEmail);

      if (matchedAccount && matchedAccount.active === false) {
        setError(
          `Account "${matchedAccount.full_name}" (${matchedAccount.email}) is deactivated by the Super Admin. Reactivate it in Super Admin -> User Accounts to sign in.`,
        );
        setBusy(false);
        return;
      }

      // Credentials are accepted for demo access; provisioned accounts supply exact name, metadata & active status.
      const user = buildDemoUser({
        role,
        email,
        fullName: matchedAccount?.full_name,
        password,
        extraData: matchedAccount?.role_meta,
      });
      prepareDemoDataForUser(user);
      setStoredWorkspace(role);
      writeDemoSession(user);

      const roleHome = WORKSPACE_BY_KEY[role].path;
      // Prefer the role home so switching roles always lands on the right workspace.
      // Honour returnTo only when it already points at that role's area.
      const target =
        returnTo && returnTo !== "/" && returnTo.startsWith(roleHome) ? returnTo : roleHome;

      window.location.href = target;
    } catch (err) {
      setError(err.message || "Could not open that workspace");
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      <AuthBrandPanel />

      <main className="flex w-full flex-col px-6 py-8 sm:px-10 lg:w-[54%] lg:px-16 lg:py-12">
        <div className="flex items-center justify-between lg:hidden">
          <Logo size={34} />
          <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            Career guidance
          </span>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border/80 bg-card px-3.5 py-1.5 text-[11px] font-medium text-muted-foreground shadow-[var(--surface-shadow-sm)]">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Career guidance · one shared student record
          </div>

          <h1 className="mt-7 font-heading text-[2rem] font-semibold leading-tight tracking-tight text-foreground sm:text-[2.15rem]">
            Welcome back
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">Sign in to continue your career journey.</p>

          {error && (
            <div className="mt-6">
              <AuthError>{error}</AuthError>
            </div>
          )}

          <form onSubmit={submit} className="mt-8 space-y-5">
            <div className="space-y-2">
              <Label>Sign in as</Label>
              <WorkspaceGrid
                selectedKey={role}
                onSelect={(workspace) => {
                  setRole(workspace.key);
                  setError("");
                }}
              />
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Pick the role, then continue — any username and password open that workspace. No verification step.
              </p>
            </div>

            {role !== "student" && accounts.some((acc) => acc.workspace === role) && (
              <div className="space-y-2 rounded-xl border border-border bg-secondary/30 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-xs font-semibold">Provisioned {WORKSPACE_BY_KEY[role]?.label} accounts</Label>
                  <span className="text-[10px] text-muted-foreground">Synced with Super Admin</span>
                </div>
                <div className="grid gap-1.5">
                  {accounts
                    .filter((acc) => acc.workspace === role)
                    .map((acc) => {
                      const selected = email.trim().toLowerCase() === String(acc.email || "").toLowerCase();
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => {
                            setEmail(acc.email);
                            setPassword("demo1234");
                            setError("");
                          }}
                          className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                            selected
                              ? "border-primary bg-primary/10"
                              : "border-border bg-card hover:border-primary/40"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11.5px]">
                            <span className="font-semibold">{acc.full_name}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                acc.active ? "bg-emerald-500/15 text-emerald-700" : "bg-destructive/15 text-destructive"
                              }`}
                            >
                              {acc.active ? "Active" : "Deactivated"}
                            </span>
                          </div>
                          <p className="mt-0.5 font-mono text-[10px] text-primary">{acc.email}</p>
                        </button>
                      );
                    })}
                  {accounts
                    .filter(
                      (acc) =>
                        acc.workspace === "student" &&
                        !STUDENT_DEMO_SCENARIOS.some((s) => s.email.toLowerCase() === String(acc.email || "").toLowerCase()),
                    )
                    .map((acc) => {
                      const selected = email.trim().toLowerCase() === String(acc.email || "").toLowerCase();
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => {
                            setEmail(acc.email);
                            setPassword("demo1234");
                            setError("");
                          }}
                          className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                            selected ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/40"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11.5px]">
                            <span className="font-semibold">{acc.full_name}</span>
                            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                              Newly registered
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10.5px] text-muted-foreground">{acc.scope}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-primary">{acc.email}</p>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {role === "student" && (
              <div className="space-y-2 rounded-xl border border-border bg-secondary/30 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-xs font-semibold">Student demo situations (1-click fill)</Label>
                  <span className="text-[10px] text-muted-foreground">Any password</span>
                </div>
                <div className="grid gap-1.5">
                  {STUDENT_DEMO_SCENARIOS.map((sc) => {
                    const selected = email.trim().toLowerCase() === sc.email.toLowerCase();
                    return (
                      <button
                        key={sc.key}
                        type="button"
                        onClick={() => {
                          setEmail(sc.email);
                          setPassword("demo1234");
                          setError("");
                        }}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                          selected
                            ? "border-primary bg-primary/10"
                            : "border-border bg-card hover:border-primary/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="font-semibold">{sc.name} ({sc.ref})</span>
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-foreground">
                            {sc.badge}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-muted-foreground">{sc.summary}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-primary">{sc.email}</p>
                      </button>
                    );
                  })}
                  {accounts
                    .filter(
                      (acc) =>
                        acc.workspace === "student" &&
                        !STUDENT_DEMO_SCENARIOS.some((s) => s.email.toLowerCase() === String(acc.email || "").toLowerCase()),
                    )
                    .map((acc) => {
                      const selected = email.trim().toLowerCase() === String(acc.email || "").toLowerCase();
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => {
                            setEmail(acc.email);
                            setPassword("demo1234");
                            setError("");
                          }}
                          className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                            selected ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/40"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11.5px]">
                            <span className="font-semibold">{acc.full_name}</span>
                            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                              Newly registered
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10.5px] text-muted-foreground">{acc.scope}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-primary">{acc.email}</p>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="login-email">Username (email)</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                autoFocus
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-xl bg-card"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <Link
                  to="/forgot-password"
                  search={returnToSearch(returnTo)}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 rounded-xl bg-card pr-16"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={busy} className="h-11 w-full rounded-xl text-sm font-semibold">
              {busy ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>

            <div className="rounded-xl border border-border bg-card p-3.5 text-center">
              <p className="text-xs text-muted-foreground">
                Demonstrating independent student onboarding?{" "}
                <Link to="/student-register" className="font-semibold text-primary hover:underline">
                  Student self-registration →
                </Link>
              </p>
            </div>
          </form>
        </div>

        <p className="mt-10 text-center text-[11px] text-muted-foreground lg:text-left">
          © 2026 Avenues · Learning and career guidance
        </p>
      </main>
    </div>
  );
}
