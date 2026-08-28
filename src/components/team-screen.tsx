import { Button, Avatar, Chip } from "@/components/ui";
import { LedgerStat, engineTasks } from "@/components/day-map";
import { computeDayTotals, parseHm, type DayTotals } from "@/lib/hour-math";
import { useDesignStore } from "@/lib/design-store";
import { exportTeamMonth } from "@/lib/export-report";
import {
  cn,
  formatHm,
  isoFromDate,
  monthDays,
  nowHm,
  startOfWeekMonday,
  todayIso,
} from "@/lib/utils";

function emptyTotals(): DayTotals {
  return { awakeMin: 0, productiveMin: 0, personalMin: 0, bufferMin: 0, sleepMissing: false };
}

function addTotals(a: DayTotals, b: DayTotals): DayTotals {
  return {
    awakeMin: a.awakeMin + b.awakeMin,
    productiveMin: a.productiveMin + b.productiveMin,
    personalMin: a.personalMin + b.personalMin,
    bufferMin: a.bufferMin + b.bufferMin,
    sleepMissing: a.sleepMissing || b.sleepMissing,
  };
}

export function TeamScreen() {
  const tasks = useDesignStore((s) => s.tasks);
  const assignments = useDesignStore((s) => s.assignments);
  const people = useDesignStore((s) => s.people);
  const bounds = useDesignStore((s) => s.bounds);
  const categories = useDesignStore((s) => s.categories);
  const setDrill = useDesignStore((s) => s.setDrill);
  const setAssignOpen = useDesignStore((s) => s.setAssignOpen);
  const setInviteOpen = useDesignStore((s) => s.setInviteOpen);
  const invites = useDesignStore((s) => s.invites);
  const promoteAdmin = useDesignStore((s) => s.promoteAdmin);
  const removeMember = useDesignStore((s) => s.removeMember);
  const setCountInTeam = useDesignStore((s) => s.setCountInTeam);
  const date = useDesignStore((s) => s.date);
  const setDate = useDesignStore((s) => s.setDate);
  const companyName = useDesignStore((s) => s.companyName);
  const logging = people.filter((p) => p.joined);
  const counted = logging.filter((p) => p.countInTeam !== false);
  const clock = nowHm();
  const nowMin = parseHm(clock);
  const today = todayIso();
  const [y, m] = date.split("-").map(Number);
  const year = y || 2026;
  const month = m || 8;
  const days = monthDays(year, month);
  const monthKey = `${year}-${String(month).padStart(2, "0")}`;
  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  function personDay(personId: string, iso: string): DayTotals {
    const dayTasks = tasks.filter((t) => t.personId === personId && t.date === iso);
    const bound = bounds.find((b) => b.personId === personId && b.date === iso);
    return computeDayTotals(
      engineTasks(dayTasks, categories),
      { wake: bound?.wake ?? null, sleep: bound?.sleep ?? null },
      { nowMin, isToday: iso === today },
    );
  }

  function companyDay(iso: string): DayTotals {
    return counted.reduce((acc, p) => addTotals(acc, personDay(p.id, iso)), emptyTotals());
  }

  const perDay = days.map((iso) => ({ iso, totals: companyDay(iso) }));
  const monthTotals = perDay.reduce((acc, d) => addTotals(acc, d.totals), emptyTotals());
  const maxAwake = Math.max(1, ...perDay.map((d) => d.totals.awakeMin));

  const weeks: { label: string; range: string; start: string; end: string; days: string[] }[] = [];
  let cursor = startOfWeekMonday(`${monthKey}-01`);
  const lastIso = days[days.length - 1];
  let w = 1;
  while (isoFromDate(cursor) <= lastIso && w < 8) {
    const ds = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(cursor);
      d.setDate(cursor.getDate() + i);
      return isoFromDate(d);
    }).filter((iso) => iso.startsWith(monthKey));
    if (ds.length) {
      const a = new Date(`${ds[0]}T12:00:00`);
      const b = new Date(`${ds[ds.length - 1]}T12:00:00`);
      weeks.push({
        label: `Week ${w}`,
        range: `${a.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${b.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
        start: ds[0],
        end: ds[ds.length - 1],
        days: ds,
      });
    }
    cursor.setDate(cursor.getDate() + 7);
    w += 1;
  }

  const selectedWeek = weeks.find((wk) => date >= wk.start && date <= wk.end) ?? weeks[weeks.length - 1];
  const weekStart = startOfWeekMonday(date);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return isoFromDate(d);
  });

  const personHours = logging.map((p) => {
    const totals = personDay(p.id, date);
    const dayTasks = tasks.filter((t) => t.personId === p.id && t.date === date);
    const open = dayTasks.filter((t) => !t.end).length;
    const done = dayTasks.filter((t) => Boolean(t.end)).length;
    return { person: p, totals, open, done };
  });

  const byDept = new Map<string, { productive: number; people: number }>();
  for (const row of personHours) {
    if (row.person.countInTeam === false) continue;
    const cur = byDept.get(row.person.department) ?? { productive: 0, people: 0 };
    cur.productive += row.totals.productiveMin;
    cur.people += 1;
    byDept.set(row.person.department, cur);
  }

  const open = assignments.filter((a) => a.state !== "done").length;
  const done = assignments.filter((a) => a.state === "done").length;
  const dayLabel = new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="flex flex-col gap-6 pb-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-faint">Team ledger</p>
          <h1 className="font-display mt-1 text-3xl font-medium tracking-tight sm:text-4xl">{companyName}</h1>
          <p className="mt-1 text-sm text-muted">
            {monthLabel} · {logging.length} logging · {invites.length} invite
            {invites.length === 1 ? "" : "s"} pending
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setInviteOpen(true)}>Add people</Button>
          <Button variant="secondary" onClick={() => setAssignOpen(true)}>
            Assign
          </Button>
        </div>
      </header>

      <p className="max-w-2xl text-sm leading-relaxed text-muted">
        Company hours for the month, then each week, then the selected day. Toggle a person
        off if their buffer (often Owner/Admin) should not inflate team totals.
      </p>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <LedgerStat
          label="Productive"
          value={formatHm(monthTotals.productiveMin)}
          hint="Month · unioned per person, then summed"
          tone="work"
        />
        <LedgerStat
          label="Personal / break"
          value={formatHm(monthTotals.personalMin)}
          tone="personal"
        />
        <LedgerStat label="Buffer" value={formatHm(monthTotals.bufferMin)} tone="buffer" />
        <LedgerStat
          label="Awake"
          value={formatHm(monthTotals.awakeMin)}
          hint={`${counted.length} in totals · ${logging.length} people`}
        />
      </div>
      <p className="text-sm text-muted">
        Headcount {logging.length}
        <span className="mx-3">In totals {counted.length}</span>
        <span className="mx-3">Open work {open}</span>
        <span>Done {done}</span>
      </p>

      <section className="rounded-[28px] bg-surface p-5 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]">
        <h2 className="text-sm font-medium">Daily split · {monthLabel}</h2>
        <p className="mt-1 text-xs text-muted">
          Company stacked hours each calendar day. Click a column to open that date.
        </p>
        <div className="mt-6 flex h-44 items-end gap-[3px]">
          {perDay.map((d) => {
            const t = d.totals;
            const h = t.awakeMin ? Math.max(18, (t.awakeMin / maxAwake) * 100) : 4;
            const pWork = t.awakeMin ? (t.productiveMin / t.awakeMin) * 100 : 0;
            const pPers = t.awakeMin ? (t.personalMin / t.awakeMin) * 100 : 0;
            const pBuf = t.awakeMin ? (t.bufferMin / t.awakeMin) * 100 : 0;
            return (
              <button
                key={d.iso}
                type="button"
                title={d.iso}
                className="flex h-full min-w-0 items-end"
                style={{ flex: "1 1 0" }}
                onClick={() => setDate(d.iso)}
              >
                <span
                  className="flex w-full flex-col-reverse overflow-hidden rounded-[3px]"
                  style={{ height: `${h}%` }}
                >
                  <span className="w-full bg-buffer" style={{ height: `${pBuf}%` }} />
                  <span className="w-full bg-personal" style={{ height: `${pPers}%` }} />
                  <span className="w-full bg-work" style={{ height: `${pWork}%` }} />
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-faint">
          <span>1</span>
          <span>8</span>
          <span>15</span>
          <span>22</span>
          <span>31</span>
        </div>
      </section>

      <section className="overflow-x-auto rounded-[28px] bg-surface p-5 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]">
        <h2 className="text-sm font-medium">Weekly breakdown</h2>
        <table className="mt-4 w-full min-w-[640px] text-left text-sm">
          <thead className="text-[11px] uppercase tracking-[0.12em] text-faint">
            <tr>
              <th className="pb-2 font-medium">Week</th>
              <th className="pb-2 font-medium">Range</th>
              <th className="pb-2 font-medium">Productive</th>
              <th className="pb-2 font-medium">Personal</th>
              <th className="pb-2 font-medium">Buffer</th>
              <th className="pb-2 font-medium">Awake</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((wk) => {
              const tot = wk.days.reduce((acc, iso) => addTotals(acc, companyDay(iso)), emptyTotals());
              const on = selectedWeek?.label === wk.label;
              return (
                <tr
                  key={wk.label}
                  className={cn("border-t border-border", on && "bg-surface-2/60")}
                >
                  <td className="py-3">
                    <button type="button" className="font-medium" onClick={() => setDate(wk.start)}>
                      {wk.label}
                    </button>
                  </td>
                  <td className="py-3 text-muted">{wk.range}</td>
                  <td className="py-3 tabular-nums text-work">{formatHm(tot.productiveMin)}</td>
                  <td className="py-3 tabular-nums text-personal">{formatHm(tot.personalMin)}</td>
                  <td className="py-3 tabular-nums text-buffer">{formatHm(tot.bufferMin)}</td>
                  <td className="py-3 tabular-nums">{formatHm(tot.awakeMin)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {selectedWeek ? (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-faint">Daily breakdown</p>
              <h2 className="font-display text-2xl font-medium tracking-tight">
                {selectedWeek.label} · {selectedWeek.range}
              </h2>
            </div>
            <p className="text-sm text-muted">
              {formatHm(
                selectedWeek.days.reduce((a, iso) => a + companyDay(iso).productiveMin, 0),
              )}{" "}
              productive this week
            </p>
          </div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {weekDays.map((iso) => {
              const d = new Date(`${iso}T12:00:00`);
              const tot = companyDay(iso);
              const on = iso === date;
              const inMonth = iso.startsWith(monthKey);
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={!inMonth}
                  onClick={() => setDate(iso)}
                  className={cn(
                    "min-h-16 min-w-16 flex-1 rounded-2xl px-3 py-2 text-center",
                    on ? "bg-sage text-accent-fg" : "bg-surface text-fg",
                    !inMonth && "opacity-30",
                  )}
                >
                  <span className="block text-[11px] text-muted">
                    {d.toLocaleDateString("en-US", { weekday: "short" })}
                  </span>
                  <span className="block text-lg tabular-nums">{d.getDate()}</span>
                  <span className="block text-[11px] tabular-nums">
                    {tot.productiveMin ? formatHm(tot.productiveMin) : "—"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="rounded-[28px] bg-surface p-5 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]">
        <h2 className="text-sm font-medium">{dayLabel}</h2>
        <p className="mt-1 text-xs text-muted">Department split for the selected day.</p>
        <ul className="mt-3">
          {[...byDept.entries()].map(([dept, row]) => (
            <li
              key={dept}
              className="flex min-h-11 items-center justify-between border-t border-border text-sm first:border-t-0"
            >
              <span>
                {dept} <span className="text-faint">· {row.people}</span>
              </span>
              <span className="tabular-nums text-work">{formatHm(row.productive)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">By person · {dayLabel}</h2>
        <p className="text-xs text-muted">
          Open a name for their tracker. Team hours toggle includes them in the charts above.
        </p>
        {personHours.map(({ person, totals, open: o, done: d }) => (
          <div
            key={person.id}
            className={cn(
              "flex flex-col gap-3 rounded-2xl bg-surface px-3 py-3 shadow-[0_0_0_1px_rgba(236,234,228,0.08)] sm:flex-row sm:items-center",
              person.countInTeam === false ? "opacity-60" : "",
            )}
          >
            <button
              type="button"
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
              onClick={() => setDrill(person.id)}
            >
              <Avatar initials={person.initials} tone={person.tone} />
              <span className="min-w-0 flex-1">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-medium">{person.name}</span>
                  {person.role === "owner" ? <Chip>Owner</Chip> : null}
                  {person.adminRequested && person.role === "employee" ? <Chip>Requested admin</Chip> : null}
                </span>
                <span className="block text-xs text-muted">
                  {person.department} · {formatHm(totals.productiveMin)} this day
                  {d || o ? ` · ${d} ended · ${o} open` : ""}
                </span>
              </span>
            </button>
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              {person.role === "owner" ? (
                <span className="text-xs text-muted">Access locked</span>
              ) : (
                <>
                  <select
                    value={person.role === "admin" ? "admin" : "employee"}
                    aria-label={`Access for ${person.name}`}
                    className="h-10 min-w-[7.5rem] flex-1 rounded-full bg-surface-2 px-3 pr-8 text-sm sm:flex-none"
                    onChange={(e) =>
                      promoteAdmin(person.id, e.target.value === "admin" ? "admin" : "employee")
                    }
                  >
                    <option value="employee">Employee</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    type="button"
                    className="h-10 px-3 text-sm text-muted hover:text-fg"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Remove ${person.name} from Pryd? Their hours stay off the team. You can invite this email again later.`,
                        )
                      ) {
                        removeMember(person.id);
                      }
                    }}
                  >
                    Remove
                  </button>
                </>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={person.countInTeam !== false}
                aria-label={`Count ${person.name} in team hours`}
                className={cn(
                  "h-10 rounded-full px-3 text-sm",
                  person.countInTeam === false ? "bg-surface-2 text-muted" : "bg-work/20 text-fg",
                )}
                onClick={() => setCountInTeam(person.id, person.countInTeam === false)}
              >
                {person.countInTeam === false ? "Hours off" : "Hours on"}
              </button>
            </div>
          </div>
        ))}
        {invites.map((inv) => (
          <div
            key={inv.id}
            className="flex flex-col gap-2 rounded-xl bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="min-w-0 break-all text-sm text-muted">
              {inv.name} · {inv.email} · {inv.department}. Hidden from logging until they join.
            </p>
            <button
              type="button"
              className="h-11 shrink-0 self-start px-2 text-sm text-muted sm:self-auto"
              onClick={() => cancelInvite(inv.id)}
            >
              Cancel
            </button>
          </div>
        ))}
      </section>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          className="flex-1"
          onClick={() =>
            exportTeamMonth({
              date,
              people,
              tasks,
              bounds,
              categories,
              kind: "pdf",
            })
          }
        >
          Download this team page PDF
        </Button>
        <Button
          variant="secondary"
          className="flex-1"
          onClick={() =>
            exportTeamMonth({
              date,
              people,
              tasks,
              bounds,
              categories,
              kind: "csv",
            })
          }
        >
          Export this team page CSV
        </Button>
      </div>
    </div>
  );
}
