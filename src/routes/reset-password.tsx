import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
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
            <Input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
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
