import { Button, Chip } from "@/components/ui";
import { useDesignStore, viewerId } from "@/lib/design-store";

export function InboxScreen() {
  const roleView = useDesignStore((s) => s.roleView);
  const assignments = useDesignStore((s) => s.assignments);
  const people = useDesignStore((s) => s.people);
  const startAssignment = useDesignStore((s) => s.startAssignment);
  const completeAssignment = useDesignStore((s) => s.completeAssignment);
  const setAssignOpen = useDesignStore((s) => s.setAssignOpen);
  const me = viewerId(roleView);
  const mine = assignments.filter((a) => a.personId === me);
  const ceoFeed = assignments;

  if (roleView === "ceo") {
    return (
      <div className="flex flex-col gap-4 pb-8">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-medium tracking-tight">Inbox</h1>
            <p className="text-sm text-muted">Started and completed from the team.</p>
          </div>
          <Button onClick={() => setAssignOpen(true)}>Assign</Button>
        </header>
        <ul className="flex flex-col gap-2">
          {ceoFeed.map((a) => {
            const p = people.find((x) => x.id === a.personId);
            return (
              <li
                key={a.id}
                className="rounded-2xl bg-surface p-4 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{a.title}</p>
                  <Chip>{a.state}</Chip>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {p?.name} · {a.department}
                  {a.targetLabel ? ` · ${a.targetLabel}` : ""}
                  {a.due ? ` · due ${a.due}` : ""}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-8">
      <header>
        <h1 className="font-display text-3xl font-medium tracking-tight">Inbox</h1>
        <p className="text-sm text-muted">Assigned work. Start writes a row on your tracker.</p>
      </header>
      {mine.length === 0 ? (
        <p className="rounded-xl bg-surface px-4 py-6 text-sm text-muted">No assigned work.</p>
      ) : (
        mine.map((a) => (
          <article
            key={a.id}
            className="rounded-2xl bg-surface p-4 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-medium">{a.title}</h2>
              <Chip>{a.state}</Chip>
            </div>
            <p className="mt-1 text-sm text-muted">
              {a.department}
              {a.due ? ` · due ${a.due}` : " · no due date"}
            </p>
            {a.notes ? <p className="mt-2 text-sm">{a.notes}</p> : null}
            {a.state === "open" ? (
              <Button className="mt-4 w-full" onClick={() => startAssignment(a.id)}>
                Start
              </Button>
            ) : null}
            {a.state === "started" ? (
              <Button className="mt-4 w-full" onClick={() => completeAssignment(a.id)}>
                Mark done
              </Button>
            ) : null}
          </article>
        ))
      )}
      <p className="text-xs text-faint">
        Assigned work uses the same hour engine. It is not a second clock.
      </p>
    </div>
  );
}
