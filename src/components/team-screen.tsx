import { Button, Avatar, Chip } from "@/components/ui";
import { LedgerStat, engineTasks } from "@/components/day-map";
import { DailySplitChart, rollSplit, type SplitDay } from "@/components/daily-split";
import { computeDayTotals, cancelledWorkMinutes, pendingWorkMinutes, parseHm, withDayStatus, type DayTotals } from "@/lib/hour-math";
import { useDesignStore } from "@/lib/design-store";
import { exportTeamMonth } from "@/lib/export-report";
import { taskTone } from "@/lib/mock";
import { presenceOf } from "@/lib/day-status";
import {
  cn,
  formatHm,
  isoFromDate,
  nowHm,
  daysInScope,
  startOfWeekMonday,
  todayIso,
} from "@/lib/utils";

function emptyTotals(): DayTotals {
  return { awakeMin: 0, productiveMin: 0, personalMin: 0, bufferMin: 0, travelMin: 0, travelFillMin: 0, deliveryMin: 0, deliveryFillMin: 0, sleepMissing: false };
}

function addTotals(a: DayTotals, b: DayTotals): DayTotals {
  return {
    awakeMin: a.awakeMin + b.awakeMin,
    productiveMin: a.productiveMin + b.productiveMin,
    personalMin: a.personalMin + b.personalMin,
    bufferMin: a.bufferMin + b.bufferMin,
    travelMin: a.travelMin + b.travelMin,
    travelFillMin: a.travelFillMin + b.travelFillMin,
    deliveryMin: a.deliveryMin + b.deliveryMin,
    deliveryFillMin: a.deliveryFillMin + b.deliveryFillMin,
    sleepMissing: a.sleepMissing || b.sleepMissing,
  };
}

export function TeamScreen() {
  const tasks = useDesignStore((s) => s.tasks);
  const assignments = useDesignStore((s) => s.assignments);
  const people = useDesignStore((s) => s.people);
  const bounds = useDesignStore((s) => s.bounds);
  const categories = useDesignStore((s) => s.categories);
  const statuses = useDesignStore((s) => s.statuses);
  const setDrill = useDesignStore((s) => s.setDrill);
  const setAssignOpen = useDesignStore((s) => s.setAssignOpen);
  const setInviteOpen = useDesignStore((s) => s.setInviteOpen);
  const invites = useDesignStore((s) => s.invites);
  const promoteAdmin = useDesignStore((s) => s.promoteAdmin);
  const removeMember = useDesignStore((s) => s.removeMember);
  const setCountInTeam = useDesignStore((s) => s.setCountInTeam);
  const cancelInvite = useDesignStore((s) => s.cancelInvite);
  const date = useDesignStore((s) => s.date);
  const setDate = useDesignStore((s) => s.setDate);
  const ledgerSpan = useDesignStore((s) => s.ledgerSpan);
  const setLedgerSpan = useDesignStore((s) => s.setLedgerSpan);
  const companyName = useDesignStore((s) => s.companyName);
  const logging = people.filter((p) => p.joined);
  const counted = logging.filter((p) => p.countInTeam !== false);
  const clock = nowHm();
  const nowMin = parseHm(clock);
  const today = todayIso();
  const [y, m] = date.split("-").map(Number);
  const year = y || 2026;
  const month = m || 8;
  const yearView = ledgerSpan === "year";
  const days = daysInScope(year, month, ledgerSpan);
  const monthKey = `${year}-${String(month).padStart(2, "0")}`;
  const monthLabel = yearView
    ? String(year)
    : new Date(year, month - 1, 1).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });

  function personDay(personId: string, iso: string): DayTotals {
    const dayTasks = tasks.filter((t) => t.personId === personId && t.date === iso);
    const bound = bounds.find((b) => b.personId === personId && b.date === iso);
    return withDayStatus(
      computeDayTotals(
        engineTasks(dayTasks, categories),
        { wake: bound?.wake ?? null, sleep: bound?.sleep ?? null },
        { nowMin, isToday: iso === today },
      ),
      bound?.dayStatus,
    );
  }

  function companyDay(iso: string): DayTotals {
    return counted.reduce((acc, p) => addTotals(acc, personDay(p.id, iso)), emptyTotals());
  }

  const perDay = days.map((iso) => ({ iso, totals: companyDay(iso) }));
  const countedIds = new Set(counted.map((p) => p.id));
  const teamTasksOn = (iso: string) =>
    tasks.filter((t) => t.date === iso && countedIds.has(t.personId));
  const splitDays: SplitDay[] = perDay.map((d) => {
    const dayTasks = teamTasksOn(d.iso);
    const engine = engineTasks(dayTasks, categories, statuses);
    const opts = { nowMin, isToday: d.iso === today };
    return {
      ...d,
      cancelMin: cancelledWorkMinutes(engine, opts),
      cancelCount: dayTasks.filter((t) => statuses.find((s) => s.id === t.statusId)?.name === "Cancelled").length,
      pendingMin: pendingWorkMinutes(engine, opts),
      pendingCount: dayTasks.filter((t) => statuses.find((s) => s.id === t.statusId)?.name === "Pending").length,
      workCount: dayTasks.filter((t) => {
        const cat = categories.find((c) => c.id === t.categoryId);
        return (
          taskTone(t, cat) === "work" &&
          statuses.find((s) => s.id === t.statusId)?.name !== "Cancelled"
        );
      }).length,
      personalCount: dayTasks.filter((t) => {
        const cat = categories.find((c) => c.id === t.categoryId);
        return taskTone(t, cat) === "personal";
      }).length,
      openCount: dayTasks.filter((t) => t.start && !t.end).length,
    };
  });
  const monthTotals = perDay.reduce((acc, d) => addTotals(acc, d.totals), emptyTotals());

  const weeks: { label: string; range: string; start: string; end: string; days: string[] }[] = [];
  if (!yearView) {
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
  }
  const months = yearView
    ? Array.from({ length: 12 }, (_, i) => {
        const key = `${year}-${String(i + 1).padStart(2, "0")}`;
        const ds = days.filter((iso) => iso.startsWith(key));
        const a = new Date(year, i, 1);
        const b = new Date(`${ds[ds.length - 1]}T12:00:00`);
        return {
          label: a.toLocaleDateString("en-US", { month: "long" }),
          range: `${a.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${b.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
          start: ds[0],
          end: ds[ds.length - 1],
          days: ds,
        };
      })
    : [];
  const groups = yearView ? months : weeks;
  const chartDays = yearView
    ? months.map((mo) => rollSplit(splitDays.filter((d) => mo.days.includes(d.iso)), mo.start, mo.label))
    : splitDays;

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
    const bound = bounds.find((b) => b.personId === p.id && b.date === date);
    return { person: p, totals, open, done, status: bound?.dayStatus, bound };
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
    <div className="flex min-w-0 flex-col gap-6 pb-10">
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
        Company hours for the {yearView ? "year" : "month"}, then each {yearView ? "month" : "week"}, then the selected day. Toggle a person
        off if their buffer (often Owner/Admin) should not inflate team totals.
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <LedgerStat
          label="Productive"
          value={formatHm(monthTotals.productiveMin)}
          hint={yearView ? "Year · unioned per person, then summed" : "Month · unioned per person, then summed"}
          tone="work"
        />
        <LedgerStat
          label="Personal / break"
          value={formatHm(monthTotals.personalMin)}
          tone="personal"
        />
        <LedgerStat
          label="Time travelled"
          value={formatHm(monthTotals.travelMin)}
          hint="Full trips"
          tone="travel"
        />
        <LedgerStat
          label="Delivery"
          value={formatHm(monthTotals.deliveryMin)}
          hint="Local drops"
          tone="delivery"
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

      <DailySplitChart
        perDay={chartDays}
        date={date}
        today={today}
        title={yearView ? "Monthly split" : "Daily split"}
        hint={
          yearView
            ? "One column per month for the team. Tap a month to open it."
            : "Tap a column for that day. Hover a color for hours and counts. Open tasks today count until now."
        }
        axis={yearView ? ["Jan", "Apr", "Jul", "Oct", "Dec"] : undefined}
        match={yearView ? "month" : "day"}
        onSelectDay={(iso) => {
          if (yearView) setLedgerSpan("month");
          setDate(iso);
        }}
      />

      <section className="min-w-0 rounded-[28px] bg-surface p-4 shadow-[0_0_0_1px_rgba(236,234,228,0.08)] sm:p-5">
        <h2 className="text-sm font-medium">{yearView ? "Monthly breakdown" : "Weekly breakdown"}</h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          {yearView
            ? "Tap a month to open its weeks. Swipe sideways for every column."
            : "Tap a week for its Deep dive. Swipe sideways. Open = In Progress or On Hold. Pending = not started."}
        </p>
        <div className="mt-4 max-w-full overflow-x-auto overscroll-x-contain pb-1">
        <table className="w-max border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr className="text-xs text-muted">
              <th className="sticky left-0 z-20 min-w-[5.5rem] bg-surface px-4 pb-3 text-left font-medium whitespace-nowrap">{yearView ? "Month" : "Week"}</th>
              <th className="min-w-[9.5rem] px-4 pb-3 text-left font-medium whitespace-nowrap">Range</th>
              <th className="min-w-[4.5rem] px-4 pb-3 text-left font-medium whitespace-nowrap">Done</th>
              <th className="min-w-[4.5rem] px-4 pb-3 text-left font-medium whitespace-nowrap">Open</th>
              <th className="min-w-[5.5rem] px-4 pb-3 text-left font-medium whitespace-nowrap">Pending</th>
              <th className="min-w-[6.25rem] px-4 pb-3 text-left font-medium whitespace-nowrap">Cancelled</th>
              <th className="min-w-[6.75rem] px-4 pb-3 text-left font-medium whitespace-nowrap">Productive</th>
              <th className="min-w-[6.25rem] px-4 pb-3 text-left font-medium whitespace-nowrap">Personal</th>
              <th className="min-w-[6.5rem] px-4 pb-3 text-left font-medium whitespace-nowrap">Travelled</th>
              <th className="min-w-[6.25rem] px-4 pb-3 text-left font-medium whitespace-nowrap">Delivery</th>
              <th className="min-w-[5.5rem] px-4 pb-3 text-left font-medium whitespace-nowrap">Buffer</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((wk) => {
              const tot = wk.days.reduce((acc, iso) => addTotals(acc, companyDay(iso)), emptyTotals());
              const weekTasks = tasks.filter((t) => wk.days.includes(t.date) && countedIds.has(t.personId));
              const nameOf = (id: string) => statuses.find((s) => s.id === id)?.name;
              const doneWk = weekTasks.filter((t) => nameOf(t.statusId) === "Completed").length;
              const openWk = weekTasks.filter((t) => {
                const n = nameOf(t.statusId);
                return n === "In Progress" || n === "On Hold";
              }).length;
              const pendingWk = weekTasks.filter((t) => nameOf(t.statusId) === "Pending").length;
              const cancelWk = weekTasks.filter((t) => nameOf(t.statusId) === "Cancelled").length;
              const on = yearView
                ? date.startsWith(wk.start.slice(0, 7))
                : selectedWeek?.label === wk.label;
              return (
                <tr
                  key={wk.label}
                  className={cn("cursor-pointer", on && "bg-surface-2")}
                  onClick={() => {
                    if (yearView) setLedgerSpan("month");
                    setDate(wk.start);
                  }}
                >
                  <td className={cn("sticky left-0 z-10 border-t border-border bg-surface px-4 py-3 font-medium whitespace-nowrap", on && "bg-surface-2")}>{wk.label}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap text-muted">{wk.range}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums">{doneWk}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums">{openWk}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums text-pending">{pendingWk}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums text-danger">{cancelWk}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums text-work">{formatHm(tot.productiveMin)}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums text-personal">{formatHm(tot.personalMin)}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums text-travel">{formatHm(tot.travelMin)}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums text-delivery">{formatHm(tot.deliveryMin)}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums text-buffer">{formatHm(tot.bufferMin)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </section>
      {!yearView && selectedWeek ? (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-faint">Deep dive</p>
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
          <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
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
                    "min-h-[4.75rem] min-w-[4.75rem] shrink-0 flex-1 rounded-2xl px-3 py-2.5 text-center",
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

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">By person · {dayLabel}</h2>
        <p className="text-xs leading-5 text-muted">
          Open a name for their tracker. Not started means no wake time that day. Off, vacation, and half day stay
          even if wake is empty. Hours on/off only changes the team charts.
        </p>
        {personHours.map(({ person, totals, open: o, done: d, bound }) => {
          const presence = presenceOf(bound);
          return (
          <div
            key={person.id}
            className={cn(
              "flex flex-col gap-4 rounded-2xl bg-surface p-4 shadow-[0_0_0_1px_rgba(236,234,228,0.08)] sm:flex-row sm:items-center",
              person.countInTeam === false ? "opacity-60" : "",
            )}
          >
            <button
              type="button"
              className="flex min-w-0 flex-1 items-start gap-3 text-left"
              onClick={() => setDrill(person.id)}
            >
              <Avatar initials={person.initials} tone={person.tone} />
              <span className="min-w-0 flex-1">
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="truncate font-medium">{person.name}</span>
                  {person.role === "owner" ? <Chip>Owner</Chip> : null}
                  {person.adminRequested && person.role === "employee" ? <Chip>Requested admin</Chip> : null}
                </span>
                <span className={cn("mt-1 block text-xs font-medium", presence.tone)}>{presence.label}</span>
                <span className="mt-1 block text-xs leading-5 text-muted">
                  {person.department} · {formatHm(totals.productiveMin)} productive
                  {totals.travelMin ? ` · ${formatHm(totals.travelMin)} travelled` : ""}
                  {totals.deliveryMin ? ` · ${formatHm(totals.deliveryMin)} delivery` : ""}
                  {d || o ? ` · ${d} ended · ${o} open` : ""}
                </span>
              </span>
            </button>
            <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center sm:justify-end">
              {person.role === "owner" ? (
                <span className="text-xs text-muted sm:px-2">Access locked</span>
              ) : (
                <>
                  <select
                    value={person.role === "admin" ? "admin" : "employee"}
                    aria-label={`Access for ${person.name}`}
                    className="h-11 w-full rounded-full bg-surface-2 px-3 pr-8 text-sm sm:w-auto sm:min-w-[8.5rem]"
                    onChange={(e) =>
                      promoteAdmin(person.id, e.target.value === "admin" ? "admin" : "employee")
                    }
                  >
                    <option value="employee">Employee</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    type="button"
                    className="h-11 w-full rounded-full bg-surface-2 px-4 text-sm text-muted hover:text-fg sm:w-auto"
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
                  "h-11 w-full rounded-full px-4 text-sm sm:w-auto",
                  person.countInTeam === false ? "bg-surface-2 text-muted" : "bg-work/20 text-fg",
                )}
                onClick={() => setCountInTeam(person.id, person.countInTeam === false)}
              >
                {person.countInTeam === false ? "Hours off" : "Hours on"}
              </button>
            </div>
          </div>
          );
        })}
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

      <div className="flex flex-col gap-3 sm:flex-row">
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
