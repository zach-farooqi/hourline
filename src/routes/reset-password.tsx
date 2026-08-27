import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, EyeOff } from "lucide-react";
import { Wordmark } from "@/components/wordmark";
import { Button, Field, Input } from "@/components/ui";
import { resetPasswordFn } from "@/lib/hourline-api";

export const Route = createFileRoute("/reset-password")({
  validateSearch: (s: Record<string, unknown>) => ({ token: String(s.token ?? "") }),
  component: ResetPassword,
});

function ResetPassword() {
  const { token } = Route.useSearch();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <Wordmark size="lg" />
      <h1 className="font-display mt-10 text-3xl font-medium tracking-tight">New password</h1>
      {done ? (
        <p className="mt-6 text-sm text-muted">
          Password updated.{" "}
          <Link to="/login" className="underline">
            Sign in
          </Link>
        </p>
      ) : (
        <form
          className="mt-6 flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!token) {
              setError("Missing reset token.");
              return;
            }
            setBusy(true);
            setError(null);
            const res = await resetPasswordFn({ data: { token, password } });
            setBusy(false);
            if (!res.ok) setError(res.error ?? "Could not reset.");
            else setDone(true);
          }}
        >
          <Field label="New password">
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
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
          {error ? <p className="text-sm text-personal">{error}</p> : null}
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save password"}
          </Button>
        </form>
      )}
    </main>
  );
}