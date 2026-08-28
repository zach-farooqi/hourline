import { useDesignStore, viewerId } from "@/lib/design-store";
import { Button } from "@/components/ui";

export function NoticesPanel() {
  const open = useDesignStore((s) => s.notifOpen);
  const setNotifOpen = useDesignStore((s) => s.setNotifOpen);
  const notices = useDesignStore((s) => s.notices);
  const roleView = useDesignStore((s) => s.roleView);
  const markNoticesRead = useDesignStore((s) => s.markNoticesRead);
  const decideAdmin = useDesignStore((s) => s.decideAdmin);
  const decideDepartment = useDesignStore((s) => s.decideDepartment);
  const people = useDesignStore((s) => s.people);
  const me = viewerId(roleView);
  const viewer = people.find((p) => p.id === me);
  const canApprove = viewer?.role === "owner" || viewer?.role === "admin";
  const mine = notices.filter(
    (n) =>
      n.personId === me &&
      n.kind !== "info",
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-bg/70">
      <aside className="flex h-full w-full max-w-md flex-col bg-surface p-5 shadow-[0_0_0_1px_rgba(236,234,228,0.12)]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl">Notifications</h2>
          <button
            type="button"
            className="grid size-11 place-items-center text-sm"
            onClick={() => setNotifOpen(false)}
          >
            Close
          </button>
        </div>
        <Button variant="secondary" className="mt-3" onClick={markNoticesRead}>
          Mark all read
        </Button>
        <ul className="mt-4 flex flex-1 flex-col gap-2 overflow-y-auto">
          {mine.map((n) => {
            const pendingAdmin =
              n.kind === "admin_request" &&
              n.relatedPersonId &&
              people.find((p) => p.id === n.relatedPersonId)?.adminRequested;
            const pendingDept =
              n.kind === "dept_request" &&
              n.relatedPersonId &&
              people.find((p) => p.id === n.relatedPersonId)?.deptRequested;
            return (
              <li key={n.id} className="rounded-xl bg-surface-2 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">{n.title}</p>
                  {!n.read ? <span className="size-2 shrink-0 rounded-full bg-accent" /> : null}
                </div>
                <p className="mt-1 text-sm text-muted">{n.body}</p>
                <p className="mt-1 text-[11px] tabular-nums text-faint">{n.at}</p>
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
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-faint">In-app only. No email pings in v1.</p>
      </aside>
    </div>
  );
}
