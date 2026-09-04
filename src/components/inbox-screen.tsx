import { useEffect } from "react";
import { Button, Chip } from "@/components/ui";
import { useDesignStore, viewerId } from "@/lib/design-store";

export function InboxScreen() {
  const roleView = useDesignStore((s) => s.roleView);
  const isLead = useDesignStore((s) => s.isLead);
  const assignments = useDesignStore((s) => s.assignments);
  const people = useDesignStore((s) => s.people);
  const notices = useDesignStore((s) => s.notices);
  const startAssignment = useDesignStore((s) => s.startAssignment);
  const completeAssignment = useDesignStore((s) => s.completeAssignment);
  const setAssignOpen = useDesignStore((s) => s.setAssignOpen);
  const openTrackerFor = useDesignStore((s) => s.openTrackerFor);
  const markNoticesRead = useDesignStore((s) => s.markNoticesRead);
  const decideAdmin = useDesignStore((s) => s.decideAdmin);
  const decideDepartment = useDesignStore((s) => s.decideDepartment);
  const drillPersonId = useDesignStore((s) => s.drillPersonId);
  const me = drillPersonId && isLead ? drillPersonId : viewerId(roleView);
  const viewingOther = Boolean(drillPersonId && isLead && drillPersonId !== viewerId(roleView));
  const viewer = people.find((p) => p.id === viewerId(roleView));
  const focus = people.find((p) => p.id === me);
  const canApprove = viewer?.role === "owner" || viewer?.role === "admin";
  const mine = assignments.filter((a) => a.personId === me && a.state !== "done");
  const teamFeed = isLead ? assignments.filter((a) => a.state !== "done") : [];
  const ACCESS = new Set([
    "admin_request",
    "admin_decision",
    "dept_request",
    "dept_decision",
    "assignment_start",
    "assignment_done",
  ]);
  const activity = notices.filter((n) => n.personId === me && n.kind && ACCESS.has(n.kind));
  const unread = activity.filter((n) => !n.read).length;

  useEffect(() => {
    if (unread > 0) markNoticesRead();
  }, [unread, markNoticesRead]);

  return (
    <div className="flex flex-col gap-6 pb-8">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight">
            {viewingOther ? `${focus?.name}’s inbox` : "Inbox"}
          </h1>
          <p className="text-sm text-muted">
            {viewingOther
              ? "Start or finish their assigned work. It lands on their tracker."
              : "Open work, Start / End from the team, and access requests. Refresh to pull new items."}
          </p>
        </div>
        {isLead ? <Button onClick={() => setAssignOpen(true)}>Assign</Button> : null}
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-muted">Activity</h2>
        {activity.length === 0 ? (
          <p className="rounded-xl bg-surface px-4 py-6 text-sm text-muted">No activity yet.</p>
        ) : (
          activity.map((n) => {
            const pendingAdmin =
              n.kind === "admin_request" &&
              n.relatedPersonId &&
              people.find((p) => p.id === n.relatedPersonId)?.adminRequested;
            const pendingDept =
              n.kind === "dept_request" &&
              n.relatedPersonId &&
              people.find((p) => p.id === n.relatedPersonId)?.deptRequested;
            const canOpenTracker =
              (n.kind === "assignment_start" || n.kind === "assignment_done") && n.relatedPersonId;
            return (
              <article
                key={n.id}
                className="rounded-2xl bg-surface p-4 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]"
              >
                <button
                  type="button"
                  className="w-full text-left"
                  onClick={() => {
                    if (canOpenTracker && n.relatedPersonId) openTrackerFor(n.relatedPersonId);
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{n.title}</p>
                    {!n.read ? <span className="size-2 shrink-0 rounded-full bg-work" /> : null}
                  </div>
                  <p className="mt-1 text-sm text-muted">{n.body}</p>
                  <p className="mt-1 text-[11px] tabular-nums text-faint">{n.at}</p>
                </button>
                {canApprove && pendingAdmin && n.relatedPersonId ? (
                  <div className="mt-3 flex gap-2">
                    <Button className="flex-1" onClick={() => decideAdmin(n.relatedPersonId!, true)}>
                      Approve
                    </Button>
                    <Button
                      variant="secondary"
                      className="flex-1"
                      onClick={() => decideAdmin(n.relatedPersonId!, false)}
                    >
                      Decline
                    </Button>
                  </div>
                ) : null}
                {canApprove && pendingDept && n.relatedPersonId ? (
                  <div className="mt-3 flex gap-2">
                    <Button className="flex-1" onClick={() => decideDepartment(n.relatedPersonId!, true)}>
                      Approve
                    </Button>
                    <Button
                      variant="secondary"
                      className="flex-1"
                      onClick={() => decideDepartment(n.relatedPersonId!, false)}
                    >
                      Decline
                    </Button>
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-muted">
          {viewingOther ? `Assigned to ${focus?.name}` : "Assigned to you"}
        </h2>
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
              {a.state !== "open" ? (
                <Button
                  variant="secondary"
                  className="mt-3 w-full"
                  onClick={() => openTrackerFor(me)}
                >
                  Open tracker
                </Button>
              ) : null}
            </article>
          ))
        )}
      </section>

      {isLead && !viewingOther ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted">Team assignments</h2>
          <p className="text-xs text-faint">Tap a card to open that person’s tracker.</p>
          <ul className="flex flex-col gap-2">
            {teamFeed.map((a) => {
              const p = people.find((x) => x.id === a.personId);
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    className="w-full rounded-2xl bg-surface p-4 text-left shadow-[0_0_0_1px_rgba(236,234,228,0.08)]"
                    onClick={() => openTrackerFor(a.personId)}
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
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
