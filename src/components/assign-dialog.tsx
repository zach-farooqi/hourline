import { useState } from "react";
import { Button, Field, Input, Avatar } from "@/components/ui";
import { DepartmentList } from "@/components/department-list";
import { useDesignStore } from "@/lib/design-store";
import { cn } from "@/lib/utils";

export function AssignDialog() {
  const open = useDesignStore((s) => s.assignOpen);
  const setAssignOpen = useDesignStore((s) => s.setAssignOpen);
  const people = useDesignStore((s) => s.people);
  const assignWork = useDesignStore((s) => s.assignWork);
  const departments = useDesignStore((s) => s.departments);
  const joined = people.filter((p) => p.joined);
  const [target, setTarget] = useState<"person" | "department" | "all">("person");
  const [personIds, setPersonIds] = useState<string[]>([]);
  const [department, setDepartment] = useState(departments[0]?.name ?? "Sales");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [due, setDue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function togglePerson(id: string) {
    setPersonIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  }

  const count =
    target === "all"
      ? joined.length
      : target === "department"
        ? joined.filter((p) => p.department === department).length
        : personIds.length;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-bg/70 p-3 pt-10 sm:items-center sm:pt-3">
      <form
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-surface p-5 shadow-[0_0_0_1px_rgba(236,234,228,0.12)] sm:rounded-3xl"
        onSubmit={(e) => {
          e.preventDefault();
          const err = assignWork({
            title,
            notes,
            due: due || null,
            target,
            personIds,
            department,
          });
          if (err) setError(err);
          else {
            setTitle("");
            setNotes("");
            setDue("");
            setPersonIds([]);
            setError(null);
          }
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl">Assign work</h2>
          <button
            type="button"
            className="grid size-11 place-items-center text-sm"
            onClick={() => setAssignOpen(false)}
          >
            Close
          </button>
        </div>
        <div className="flex flex-col gap-5">
          <p className="text-xs font-medium tracking-wide text-muted">Send to</p>
          <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
            {(
              [
                ["person", "People"],
                ["department", "Department"],
                ["all", "Everyone"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`h-11 rounded-lg text-sm ${
                  target === id ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted"
                }`}
                onClick={() => setTarget(id)}
              >
                {label}
              </button>
            ))}
          </div>
          {target === "person" ? (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-medium tracking-wide text-muted">Team members</p>
                <button
                  type="button"
                  className="h-11 text-xs text-muted"
                  onClick={() =>
                    setPersonIds(
                      personIds.length === joined.length ? [] : joined.map((p) => p.id),
                    )
                  }
                >
                  {personIds.length === joined.length ? "Clear" : "Select all"}
                </button>
              </div>
              <ul className="max-h-56 overflow-y-auto rounded-xl bg-surface-2 p-1">
                {joined.map((p) => {
                  const on = personIds.includes(p.id);
                  return (
                    <li key={p.id}>
                      <label
                        className={cn(
                          "flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5",
                          on && "bg-bg/60",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => togglePerson(p.id)}
                          className="size-4 accent-[#d8d4cb]"
                        />
                        <Avatar initials={p.initials} tone={p.tone} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm">{p.name}</span>
                          <span className="block text-[11px] text-faint">{p.department}</span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
          {target === "department" ? (
            <DepartmentList selected={department} onSelect={setDepartment} />
          ) : null}
          <p className="text-xs text-muted">
            {count} inbox{count === 1 ? "" : "es"} · pending invites are skipped
          </p>
          <Field label="Title">
            <Input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Q3 recap"
            />
          </Field>
          <Field label="Notes">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-lg bg-surface-2 p-3 text-base text-fg"
            />
          </Field>
          <Field label="Due (optional)">
            <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </Field>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <Button type="submit">Send to inbox</Button>
        </div>
      </form>
    </div>
  );
}
