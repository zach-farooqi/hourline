import { useState } from "react";
import { Button, Field, Input } from "@/components/ui";
import { DepartmentList } from "@/components/department-list";
import { useDesignStore } from "@/lib/design-store";

const JOIN_LINK =
  typeof window !== "undefined" ? `${window.location.origin}/login` : "https://hourline-psi.vercel.app/login";

export function InviteDialog() {
  const open = useDesignStore((s) => s.inviteOpen);
  const setInviteOpen = useDesignStore((s) => s.setInviteOpen);
  const inviteEmployee = useDesignStore((s) => s.inviteEmployee);
  const departments = useDesignStore((s) => s.departments);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [department, setDepartment] = useState(departments[0]?.name ?? "Sales");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-bg/70 p-3 sm:items-center">
      <form
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-surface p-5 shadow-[0_0_0_1px_rgba(236,234,228,0.12)] sm:rounded-3xl"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          setOk(null);
          const err = await inviteEmployee(email, department, name);
          setBusy(false);
          if (err) setError(err);
          else {
            setOk(`Invite saved for ${email.trim().toLowerCase()}.`);
            setName("");
          }
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl">Add employee</h2>
          <button
            type="button"
            className="grid size-11 place-items-center text-sm"
            onClick={() => setInviteOpen(false)}
          >
            Close
          </button>
        </div>
        <div className="flex flex-col gap-3">
          <Field label="Work email">
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
            />
          </Field>
          <Field label="Name (optional)">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Display name" />
          </Field>
          <DepartmentList selected={department} onSelect={setDepartment} />
          {error ? <p className="text-sm text-personal">{error}</p> : null}
          {ok ? <p className="text-sm text-work">{ok}</p> : null}
          <Button type="submit" disabled={busy}>
            {busy ? "Sending…" : "Send invite"}
          </Button>
          <button
            type="button"
            className="h-11 rounded-lg bg-surface-2 text-sm"
            onClick={async () => {
              await navigator.clipboard.writeText(JOIN_LINK);
              setCopied(true);
            }}
          >
            {copied ? "Join link copied" : "Copy join link"}
          </button>
          <p className="text-xs text-faint">
            Email comes from your Gmail once SMTP is connected (no domain needed). Until then, copy
            the join link and send it yourself: {JOIN_LINK}
          </p>
        </div>
      </form>
    </div>
  );
}
