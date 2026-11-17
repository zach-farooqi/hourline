import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { Wordmark } from "@/components/wordmark";
import { TrackerScreen } from "@/components/tracker-screen";
import { DashboardScreen } from "@/components/dashboard-screen";
import { InboxScreen } from "@/components/inbox-screen";
import { TeamScreen } from "@/components/team-screen";
import { ProfileScreen } from "@/components/profile-screen";
import { AssignDialog } from "@/components/assign-dialog";
import { InviteDialog } from "@/components/invite-dialog";
import { DownloadMenu } from "@/components/download-menu";
import { Avatar } from "@/components/ui";
import { useDesignStore, type AppTab } from "@/lib/design-store";
import { cn, LEDGER_YEARS } from "@/lib/utils";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

const PRIMARY: { id: AppTab; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "today", label: "Daily tracker" },
];

const MORE: { id: AppTab; label: string; ceoOnly?: boolean }[] = [
  { id: "team", label: "Team", ceoOnly: true },
  { id: "inbox", label: "Inbox" },
];

export function AppShell() {
  const { user, isPending } = useCurrentUserState();
  const hydrate = useDesignStore((s) => s.hydrate);
  const hydrated = useDesignStore((s) => s.hydrated);
  const waitReason = useDesignStore((s) => s.waitReason);
  const meId = useDesignStore((s) => s.meId);
  const isLead = useDesignStore((s) => s.isLead);
  const tab = useDesignStore((s) => s.tab);
  const setTab = useDesignStore((s) => s.setTab);
  const drillPersonId = useDesignStore((s) => s.drillPersonId);
  const setDrill = useDesignStore((s) => s.setDrill);
  const notices = useDesignStore((s) => s.notices);
  const assignments = useDesignStore((s) => s.assignments);
  const people = useDesignStore((s) => s.people);
  const date = useDesignStore((s) => s.date);
  const setDate = useDesignStore((s) => s.setDate);
  const ledgerSpan = useDesignStore((s) => s.ledgerSpan);
  const setLedgerSpan = useDesignStore((s) => s.setLedgerSpan);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [sessionStuck, setSessionStuck] = useState(false);

  useEffect(() => {
    if (!user || hydrated) return;
    void hydrate();
  }, [user?.id, hydrated, hydrate]);

  useEffect(() => {
    if (tab === "chat") setTab("dashboard");
  }, [tab, setTab]);

  useEffect(() => {
    if (!isPending) {
      setSessionStuck(false);
      return;
    }
    const t = window.setTimeout(() => setSessionStuck(true), 8000);
    return () => window.clearTimeout(t);
  }, [isPending]);

  const person = people.find((p) => p.id === meId);
  const unread = notices.filter(
    (n) =>
      n.personId === meId &&
      !n.read &&
      (n.kind === "admin_request" ||
        n.kind === "dept_request" ||
        n.kind === "admin_decision" ||
        n.kind === "dept_decision" ||
        n.kind === "assignment_start" ||
        n.kind === "assignment_done"),
  ).length;
  const openMine = assignments.filter((a) => a.personId === meId && a.state === "open").length;
  const inboxCount = unread + openMine;
  const extra = MORE.filter((t) => !t.ceoOnly || isLead);
  const trackerId = isLead && drillPersonId ? drillPersonId : meId;
  const [year, month] = (date || "2026-08-25").split("-").map(Number);
  const ledger = tab === "today" || tab === "dashboard" || tab === "team";

  function pickMonth(value: string) {
    if (value === "all") {
      setLedgerSpan("year");
      return;
    }
    setLedgerSpan("month");
    const m = Number(value);
    const day = Number((date || "").slice(8)) || 1;
    const last = new Date(year, m, 0).getDate();
    setDate(`${year}-${String(m).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`);
  }

  function pickYear(value: string) {
    const y = Number(value);
    const m = month || 1;
    const day = Number((date || "").slice(8)) || 1;
    const last = new Date(y, m, 0).getDate();
    setDate(`${y}-${String(m).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`);
  }

  if (isPending) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg px-6 text-center text-muted">
        {sessionStuck ? (
          <div className="flex max-w-sm flex-col gap-3">
            <p>Sign-in is taking too long. Refresh, or open login.</p>
            <button
              type="button"
              className="h-11 rounded-lg bg-accent text-sm text-accent-fg"
              onClick={() => {
                window.location.assign("/login");
              }}
            >
              Go to sign in
            </button>
          </div>
        ) : (
          "Loading Hourline…"
        )}
      </div>
    );
  }
  if (!user) return <RedirectToSignIn />;
  if (!hydrated) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg text-muted">
        Opening Pryd…
      </div>
    );
  }
  if (waitReason) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5">
        <Wordmark size="md" />
        <h1 className="font-display mt-8 text-3xl">Waiting on Pryd</h1>
        <p className="mt-3 text-sm text-muted">{waitReason}</p>
        <p className="mt-6 text-sm text-faint">Signed in as {user.primaryEmail}</p>
      </main>
    );
  }
  return (
    <div className="min-h-dvh bg-bg">
      <div className="border-b border-border/80">
        <div className="mx-auto flex max-w-[1180px] items-center gap-1 px-4 py-2.5 sm:px-8">
          <button
            type="button"
            onClick={() => {
              setDrill(null);
              setTab("dashboard");
            }}
            className="mr-3"
          >
            <Wordmark size="sm" />
          </button>
          {PRIMARY.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "hidden h-10 rounded-full px-4 text-sm md:inline-flex md:items-center",
                tab === t.id ? "bg-surface-2 text-fg" : "text-muted hover:text-fg",
              )}
            >
              {t.label}
            </button>
          ))}
          {extra.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "hidden h-10 rounded-full px-3 text-sm md:inline-flex md:items-center gap-1.5",
                tab === t.id ? "bg-surface-2 text-fg" : "text-muted hover:text-fg",
              )}
            >
              {t.label}
              {t.id === "inbox" && inboxCount > 0 ? (
                <span className="grid min-w-5 h-5 place-items-center rounded-full bg-work px-1 text-[10px] font-medium text-white">
                  {inboxCount > 9 ? "9+" : inboxCount}
                </span>
              ) : null}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-2">
            {ledger ? (
              <>
                <select
                  value={ledgerSpan === "year" ? "all" : month}
                  onChange={(e) => pickMonth(e.target.value)}
                  className="hidden h-10 rounded-full bg-surface px-3 pr-8 text-sm sm:block"
                  aria-label="Month"
                >
                  <option value="all">All months</option>
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {new Date(2000, i, 1).toLocaleDateString("en-US", { month: "long" })}
                    </option>
                  ))}
                </select>
                <select
                  value={year}
                  onChange={(e) => pickYear(e.target.value)}
                  className="hidden h-10 rounded-full bg-surface px-3 pr-8 text-sm sm:block"
                  aria-label="Year"
                >
                  {LEDGER_YEARS.map((yr) => (
                    <option key={yr}>{yr}</option>
                  ))}
                </select>
                <div className="relative">
                  <button
                    type="button"
                    className="grid size-10 place-items-center rounded-full bg-surface"
                    aria-label="Download this page"
                    aria-expanded={downloadOpen}
                    onClick={() => setDownloadOpen((v) => !v)}
                  >
                    <Download className="size-4" />
                  </button>
                  <DownloadMenu open={downloadOpen} onClose={() => setDownloadOpen(false)} />
                </div>
              </>
            ) : null}
            <button
              type="button"
              className="grid size-10 place-items-center"
              aria-label="Profile"
              onClick={() => setTab("profile")}
            >
              <Avatar
                initials={person?.initials ?? "?"}
                tone={person?.tone ?? "#4e8d88"}
                size="sm"
              />
            </button>
          </div>
        </div>
        {ledger ? (
          <div className="mx-auto flex max-w-[1180px] gap-2 px-4 pb-2.5 sm:hidden sm:px-8">
            <select
              value={ledgerSpan === "year" ? "all" : month}
              onChange={(e) => pickMonth(e.target.value)}
              className="h-11 min-h-11 flex-1 rounded-full bg-surface px-3 pr-8 text-sm"
              aria-label="Month"
            >
              <option value="all">All months</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={`m-${i + 1}`} value={i + 1}>
                  {new Date(2000, i, 1).toLocaleDateString("en-US", { month: "long" })}
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => pickYear(e.target.value)}
              className="h-11 min-h-11 w-[6.25rem] rounded-full bg-surface px-3 pr-8 text-sm"
              aria-label="Year"
            >
              {LEDGER_YEARS.map((yr) => (
                <option key={`y-${yr}`}>{yr}</option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {drillPersonId && isLead && (tab === "today" || tab === "dashboard" || tab === "inbox") ? (
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-3 px-4 pt-3 sm:px-8">
          <button
            type="button"
            className="h-10 text-sm text-muted"
            onClick={() => {
              setDrill(null);
              setTab("team");
            }}
          >
            ← Back to team
          </button>
          <p className="text-sm text-muted">
            Viewing {people.find((p) => p.id === drillPersonId)?.name}’s ledger
          </p>
          <button type="button" className="h-10 text-sm text-muted" onClick={() => setTab("dashboard")}>
            Dashboard
          </button>
          <button type="button" className="h-10 text-sm text-muted" onClick={() => setTab("today")}>
            Tracker
          </button>
          <button type="button" className="h-10 text-sm text-muted" onClick={() => setTab("inbox")}>
            Inbox
          </button>
        </div>
      ) : null}

      <main className="mx-auto w-full min-w-0 max-w-[1180px] flex-1 px-4 pt-6 pb-32 sm:px-8 md:pb-16">
        {tab === "today" ? <TrackerScreen personId={trackerId} /> : null}
        {tab === "dashboard" ? <DashboardScreen personId={trackerId} /> : null}
        {tab === "inbox" ? <InboxScreen /> : null}
        {tab === "team" && isLead ? <TeamScreen /> : null}
        {tab === "profile" ? <ProfileScreen /> : null}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden">
        <ul className="mx-auto flex max-w-[1180px] gap-1 px-2">
          {[...PRIMARY, ...extra, { id: "profile" as AppTab, label: "You" }].map((t) => {
            const on = tab === t.id;
            return (
              <li key={t.id} className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "flex h-16 w-full flex-col items-center justify-center gap-1 px-1 text-[11px] leading-none",
                    on ? "text-fg" : "text-faint",
                  )}
                >
                  {t.id === "dashboard" ? "Dash" : t.id === "today" ? "Day" : t.label}
                  {t.id === "inbox" && inboxCount > 0 ? (
                    <span className="mt-0.5 grid min-w-4 h-4 place-items-center rounded-full bg-work px-1 text-[9px] text-white">
                      {inboxCount > 9 ? "9+" : inboxCount}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <AssignDialog />
      <InviteDialog />
    </div>
  );
}
