import { useState } from "react";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { Eye, EyeOff } from "lucide-react";
import { authClient, authEnabled } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { Wordmark } from "@/components/wordmark";
import { Button, Field, Input } from "@/components/ui";
import { requestPasswordResetFn } from "@/lib/hourline-api";

export const Route = createFileRoute("/login")({ component: Login });

function Login() {
  const { user, isPending } = useCurrentUserState();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isPending) {
    return (
      <main className="grid min-h-dvh place-items-center bg-bg text-muted">
        Loading…
      </main>
    );
  }
  if (user) return <Navigate to="/" />;

  async function onEmail(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === "forgot") {
        await requestPasswordResetFn({ data: email });
        setInfo("If that email is on Pryd, a reset link is on its way. Check spam too.");
        setBusy(false);
        return;
      }
      if (mode === "up") {
        const { error: err } = await authClient.signUp.email({
          email,
          password,
          name: email.split("@")[0],
        });
        if (err) throw new Error(err.message ?? "Could not create account");
      } else {
        const { error: err } = await authClient.signIn.email({ email, password });
        if (err) throw new Error(err.message ?? "Could not sign in");
      }
      window.location.href = "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
      setBusy(false);
    }
  }

  const title =
    mode === "forgot" ? "Forgot password" : mode === "in" ? "Sign in" : "Create account";

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <Wordmark size="lg" />
      <p className="mt-3 max-w-[28ch] text-sm text-muted">
        The day, counted true. Personal tracker and company layer.
      </p>
      <h1 className="font-display mt-10 text-3xl font-medium tracking-tight">{title}</h1>
      {!authEnabled ? (
        <p className="mt-6 text-sm text-muted">Sign-in is disabled.</p>
      ) : (
        <>
          <form className="mt-6 flex flex-col gap-5" onSubmit={onEmail}>
            <Field label="Email">
              <Input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </Field>
            {mode !== "forgot" ? (
              <Field label="Password">
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete={mode === "up" ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-24"
                  />
                  <button
                    type="button"
                    className="absolute top-0 right-0 flex h-11 items-center gap-1.5 px-3 text-xs text-muted"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </Field>
            ) : null}
            {error ? <p className="text-sm text-personal">{error}</p> : null}
            {info ? <p className="text-sm text-work">{info}</p> : null}
            <Button type="submit" disabled={busy}>
              {busy
                ? "Working…"
                : mode === "forgot"
                  ? "Send reset link"
                  : mode === "in"
                    ? "Sign in"
                    : "Create account"}
            </Button>
          </form>
          <div className="mt-5 flex flex-col gap-2">
            {mode === "in" ? (
              <button
                type="button"
                className="min-h-11 text-left text-sm text-muted"
                onClick={() => {
                  setMode("forgot");
                  setError(null);
                  setInfo(null);
                }}
              >
                Forgot password?
              </button>
            ) : null}
            <button
              type="button"
              className="min-h-11 text-left text-sm text-muted"
              onClick={() => {
                setMode(mode === "in" ? "up" : "in");
                setError(null);
                setInfo(null);
              }}
            >
              {mode === "up" ? "Have an account? Sign in" : "Need an account? Create one"}
            </button>
          </div>
        </>
      )}
    </main>
  );
}