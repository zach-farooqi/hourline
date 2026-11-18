import { Button, Chip, statusChipClass } from "@/components/ui";
import { exportPersonMonth } from "@/lib/export-report";
import { LedgerStat, LoggedGantt, engineTasks } from "@/components/day-map";
import { DailySplitChart, rollSplit, type SplitDay } from "@/components/daily-split";
import {
  computeDayTotals,
  cancelledWorkMinutes,
  pendingWorkMinutes,
  parseHm,
  withDayStatus,
  type DayTotals,
} from "@/lib/hour-math";
import { useDesignStore } from "@/lib/design-store";
import {
  formatClock,
  formatHm,
  isoFromDate,
  nowHm,
  daysInScope,
  startOfWeekMonday,
  todayIso,
} from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Category, Task } from "@/lib/mock";
import { taskTone } from "@/lib/mock";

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

export function DashboardScreen({ personId }: { personId: string }) {
  const tasks = useDesignStore((s) => s.tasks);
  const bounds = useDesignStore((s) => s.bounds);
  const categories = useDesignStore((s) => s.categories);
  const statuses = useDesignStore((s) => s.statuses);
  const date = useDesignStore((s) => s.date);
  const setDate = useDesignStore((s) => s.setDate);
  const ledgerSpan = useDesignStore((s) => s.ledgerSpan);
  const setLedgerSpan = useDesignStore((s) => s.setLedgerSpan);
  const setTab = useDesignStore((s) => s.setTab);
  const people = useDesignStore((s) => s.people);
  const person = people.find((p) => p.id === personId);
  const mine = tasks.filter((t) => t.personId === personId);
  const [y, m] = date.split("-").map(Number);
  const year = y || 2026;
  const month = m || 8;
  const yearView = ledgerSpan === "year";
  const days = daysInScope(year, month, ledgerSpan);
  const clock = nowHm();
  const nowMin = parseHm(clock);
  const today = todayIso();

  function totalsOn(iso: string): DayTotals {
    const dayTasks = mine.filter((t) => t.date === iso);
    const bound = bounds.find((b) => b.personId === personId && b.date === iso);
    return withDayStatus(
      computeDayTotals(
        engineTasks(dayTasks, categories, statuses),
        { wake: bound?.wake ?? null, sleep: bound?.sleep ?? null },
        { nowMin, isToday: iso === today },
      ),
      bound?.dayStatus,
    );
  }

  function cancelledMinOn(iso: string): number {
    const dayTasks = mine.filter((t) => t.date === iso);
    return cancelledWorkMinutes(engineTasks(dayTasks, categories, statuses), {
      nowMin,
      isToday: iso === today,
    });
  }

  function cancelledCountOn(iso: string): number {
    return mine.filter(
      (t) =>
        t.date === iso && statuses.find((s) => s.id === t.statusId)?.name === "Cancelled",
    ).length;
  }

  function dayKind(task: Task) {
    return taskTone(
      task,
      categories.find((c) => c.id === task.categoryId),
    );
  }

  function productiveCountOn(iso: string): number {
    return mine.filter(
      (t) =>
        t.date === iso &&
        dayKind(t) === "work" &&
        statuses.find((s) => s.id === t.statusId)?.name !== "Cancelled",
    ).length;
  }

  function personalCountOn(iso: string): number {
    return mine.filter((t) => t.date === iso && dayKind(t) === "personal").length;
  }

  function statusName(task: Task) {
    return statuses.find((s) => s.id === task.statusId)?.name;
  }

  function pendingMinOn(iso: string): number {
    const dayTasks = mine.filter((t) => t.date === iso);
    return pendingWorkMinutes(engineTasks(dayTasks, categories, statuses), {
      nowMin,
      isToday: iso === today,
    });
  }

  function pendingCountOn(iso: string): number {
    return mine.filter((t) => t.date === iso && statusName(t) === "Pending").length;
  }

  function openCountOn(iso: string): number {
    return mine.filter((t) => t.date === iso && t.start && !t.end).length;
  }

  const perDay = days.map((iso) => ({ iso, totals: totalsOn(iso) }));
  const splitDays: SplitDay[] = perDay.map((d) => ({
    ...d,
    cancelMin: cancelledMinOn(d.iso),
    cancelCount: cancelledCountOn(d.iso),
    pendingMin: pendingMinOn(d.iso),
    pendingCount: pendingCountOn(d.iso),
    workCount: productiveCountOn(d.iso),
    personalCount: personalCountOn(d.iso),
    openCount: openCountOn(d.iso),
    dayStatus: bounds.find((b) => b.personId === personId && b.date === d.iso)?.dayStatus,
  }));
  const monthTotals = perDay.reduce((acc, d) => addTotals(acc, d.totals), emptyTotals());
  const scopeKey = yearView ? `${year}-` : `${year}-${String(month).padStart(2, "0")}`;
  const monthTasks = mine.filter((t) => t.date.startsWith(scopeKey));
  const workCount = monthTasks.filter(
    (t) => categories.find((c) => c.id === t.categoryId)?.kind === "work",
  ).length;
  const completed = monthTasks.filter((t) => statuses.find((s) => s.id === t.statusId)?.name === "Completed").length;
  const inProg = monthTasks.filter((t) => statuses.find((s) => s.id === t.statusId)?.name === "In Progress").length;
  const pending = monthTasks.filter((t) => statuses.find((s) => s.id === t.statusId)?.name === "Pending").length;
  const cancelled = monthTasks.filter((t) => statuses.find((s) => s.id === t.statusId)?.name === "Cancelled").length;

  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const weekStart = startOfWeekMonday(date);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return isoFromDate(d);
  });

  const weeks: { label: string; range: string; start: string; end: string; days: string[] }[] = [];
  if (!yearView) {
  let cursor = startOfWeekMonday(`${year}-${String(month).padStart(2, "0")}-01`);
  const lastIso = days[days.length - 1];
  let w = 1;
  while (isoFromDate(cursor) <= lastIso && w < 8) {
    const ds = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(cursor);
      d.setDate(cursor.getDate() + i);
      return isoFromDate(d);
    }).filter((iso) => iso.startsWith(`${year}-${String(month).padStart(2, "0")}`));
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
        const mth = i + 1;
        const key = `${year}-${String(mth).padStart(2, "0")}`;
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

  const selectedTasks = mine.filter((t) => t.date === date);
  const selectedBound = bounds.find((b) => b.personId === personId && b.date === date);
  const selectedTotals = totalsOn(date);
  const selectedWeek = weeks.find((wk) => date >= wk.start && date <= wk.end) ?? weeks[weeks.length - 1];

  return (
    <div className="flex min-w-0 flex-col gap-8 pb-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[11px] uppercase tracking-[0.2em] text-faint">
            {yearView ? "Year ledger" : "Monthly ledger"}
          </p>
          <h1 className="font-display mt-2 text-[2.6rem] leading-none font-medium tracking-tight sm:text-5xl">
            {yearView ? String(year) : monthLabel}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Productive hours are the union of work blocks minus any personal or break time sitting
            inside them. Overlaps never double-count. Time travelled is a city-to-city trip. Delivery is a local drop, such as UPS or a pallet run. Neither is productive. Work during either still counts as productive.
          </p>
        </div>
        <p className="pt-8 text-sm tabular-nums text-muted">
          {yearView ? `${year}-01-01 → ${year}-12-31` : `${days[0]} → ${days[days.length - 1]}`}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <LedgerStat
          label="Productive"
          value={formatHm(monthTotals.productiveMin)}
          hint={`${(monthTotals.productiveMin / 60).toFixed(2)} h unioned`}
          tone="work"
        />
        <LedgerStat
          label="Personal / break"
          value={formatHm(monthTotals.personalMin)}
          hint="Wins over overlapping work"
          tone="personal"
        />
        <LedgerStat
          label="Time travelled"
          value={formatHm(monthTotals.travelMin)}
          hint="Full trips, not added on top"
          tone="travel"
        />
        <LedgerStat
          label="Delivery"
          value={formatHm(monthTotals.deliveryMin)}
          hint="Local drops, not productive"
          tone="delivery"
        />
        <LedgerStat
          label="Buffer"
          value={formatHm(monthTotals.bufferMin)}
          hint="Awake time with nothing logged"
          tone="buffer"
        />
        <LedgerStat
          label="Awake"
          value={formatHm(monthTotals.awakeMin)}
          hint={`${perDay.filter((d) => d.totals.awakeMin > 0).length} days with wake`}
        />
      </div>

      <p className="text-sm text-muted">
        <span className="text-fg">{workCount} Work tasks</span>
        <span className="mx-3 text-work">{completed} Completed</span>
        <span className="text-personal">{inProg} In progress</span>
        <span className="mx-3 text-faint">{pending} Pending</span>
        <span className="text-danger">{cancelled} Cancelled</span>
      </p>

      <DailySplitChart
        perDay={chartDays}
        date={date}
        today={today}
        title={yearView ? "Monthly split" : "Daily split"}
        hint={
          yearView
            ? "One column per month. Tap a month to open it. Hover a color for hours and counts."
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
            ? "Tap a month to open its weeks. Away = Off or Vacation days. Swipe sideways for every column."
            : "Tap a week to open its Deep dive. Swipe sideways. Open = In Progress or On Hold. Pending = not started."}
        </p>
        <div className="mt-4 max-w-full overflow-x-auto overscroll-x-contain pb-1">
        <table className="w-max border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr className="text-xs text-muted">
              <th className="sticky left-0 z-20 min-w-[5.5rem] bg-surface px-4 pb-3 text-left font-medium whitespace-nowrap">{yearView ? "Month" : "Week"}</th>
              <th className="min-w-[9.5rem] px-4 pb-3 text-left font-medium whitespace-nowrap">Range</th>
              <th className="min-w-[4.5rem] px-4 pb-3 text-left font-medium whitespace-nowrap">Away</th>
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
              const tot = wk.days.reduce((acc, iso) => addTotals(acc, totalsOn(iso)), emptyTotals());
              const awayWk = wk.days.filter((iso) => {
                const st = bounds.find((b) => b.personId === personId && b.date === iso)?.dayStatus;
                return st === "off" || st === "vacation";
              }).length;
              const done = mine.filter(
                (t) =>
                  wk.days.includes(t.date) &&
                  statuses.find((s) => s.id === t.statusId)?.name === "Completed",
              ).length;
              const open = mine.filter((t) => {
                const n = statuses.find((s) => s.id === t.statusId)?.name;
                return wk.days.includes(t.date) && (n === "In Progress" || n === "On Hold");
              }).length;
              const cancelledWk = mine.filter(
                (t) =>
                  wk.days.includes(t.date) &&
                  statuses.find((s) => s.id === t.statusId)?.name === "Cancelled",
              ).length;
              const pendingWk = mine.filter(
                (t) =>
                  wk.days.includes(t.date) &&
                  statuses.find((s) => s.id === t.statusId)?.name === "Pending",
              ).length;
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
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums">{awayWk}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums">{done}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums">{open}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums text-pending">{pendingWk}</td>
                  <td className="border-t border-border px-4 py-3 whitespace-nowrap tabular-nums text-danger">{cancelledWk}</td>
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
                selectedWeek.days.reduce((a, iso) => a + totalsOn(iso).productiveMin, 0),
              )}{" "}
              productive this week
            </p>
          </div>
          <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
            {weekDays.map((iso) => {
              const d = new Date(`${iso}T12:00:00`);
              const tot = totalsOn(iso);
              const on = iso === date;
              const inMonth = iso.startsWith(`${year}-${String(month).padStart(2, "0")}`);
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={!inMonth}
                  onClick={() => setDate(iso)}
                  className={cn(
                    "min-h-[4.75rem] min-w-[4.75rem] shrink-0 flex-1 rounded-2xl px-3 py-2.5 text-center",
                    on ? "bg-[#d7e4d6] text-accent-fg" : "bg-surface text-fg",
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
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium">
              {new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
                weekday: "short",
                year: "numeric",
                month: "numeric",
                day: "numeric",
              }).replaceAll("/", "-")}
            </h2>
            {selectedTotals.sleepMissing || !selectedBound?.wake ? (
              <p className="mt-1 text-xs text-muted">
                Wake or sleep is missing — buffer cannot be fully trusted.
              </p>
            ) : null}
          </div>
          <Button variant="secondary" className="rounded-full" onClick={() => setTab("today")}>
            Open in tracker
          </Button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <LedgerStat label="Productive" value={formatHm(selectedTotals.productiveMin)} tone="work" />
          <LedgerStat label="Personal" value={formatHm(selectedTotals.personalMin)} tone="personal" />
          <LedgerStat label="Time travelled" value={formatHm(selectedTotals.travelMin)} tone="travel" />
          <LedgerStat label="Delivery" value={formatHm(selectedTotals.deliveryMin)} tone="delivery" />
          <LedgerStat label="Buffer" value={formatHm(selectedTotals.bufferMin)} tone="buffer" />
          <LedgerStat label="Awake" value={formatHm(selectedTotals.awakeMin)} />
        </div>
        <div className="mt-5">
          <LoggedGantt
            tasks={selectedTasks}
            categories={categories}
            statuses={statuses}
            wake={selectedBound?.wake ?? null}
            sleep={selectedBound?.sleep ?? null}
            nowMin={nowMin}
            isToday={date === today}
          />
        </div>
        <ul className="mt-6">
          {selectedTasks.map((task) => (
            <DayTaskRow key={task.id} task={task} categories={categories} statuses={statuses} />
          ))}
        </ul>
      </section>

      <MathExplainer />

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          className="flex-1"
          disabled={!person}
          onClick={() =>
            person &&
            exportPersonMonth({
              person,
              date,
              tasks,
              bounds,
              categories,
              kind: "pdf",
            })
          }
        >
          Download this month PDF
        </Button>
        <Button
          variant="secondary"
          className="flex-1"
          disabled={!person}
          onClick={() =>
            person &&
            exportPersonMonth({
              person,
              date,
              tasks,
              bounds,
              categories,
              kind: "csv",
            })
          }
        >
          Export this month CSV
        </Button>
      </div>
    </div>
  );
}

function DayTaskRow({
  task,
  categories,
  statuses,
}: {
  task: Task;
  categories: Category[];
  statuses: { id: string; name: string }[];
}) {
  const cat = categories.find((c) => c.id === task.categoryId);
  const st = statuses.find((s) => s.id === task.statusId);
  return (
    <li className="flex flex-col gap-2 border-t border-border py-3 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <span className="tabular-nums text-xs text-muted sm:text-sm">
        {formatClock(task.start)}
        {task.end ? ` – ${formatClock(task.end)}` : " – now"}
      </span>
      <span className="min-w-0 flex-1 line-clamp-2 font-medium">{task.name}</span>
      <span className="flex flex-wrap gap-1.5">
        <Chip>{cat?.name}</Chip>
        <Chip className={statusChipClass(st?.name)}>{st?.name}</Chip>
      </span>
    </li>
  );
}

function MathExplainer() {
  const start = 10 * 60;
  const end = 16 * 60;
  const span = end - start;
  const rows = [
    { name: "Deep work block", left: 0, width: 4 * 60, tone: "work" as const },
    { name: "Side task", left: 2.5 * 60, width: 30, tone: "work" as const },
    { name: "Lunch", left: 3 * 60, width: 30, tone: "personal" as const },
    { name: "Follow-on work", left: 3 * 60, width: 2 * 60, tone: "work" as const },
    { name: "Wrap-up", left: 5.5 * 60, width: 30, tone: "work" as const },
  ];
  const allocated = [
    { left: 0, width: 3 * 60, tone: "work" as const },
    { left: 3 * 60, width: 30, tone: "personal" as const },
    { left: 3.5 * 60, width: 90, tone: "work" as const },
    { left: 5 * 60, width: 30, tone: "buffer" as const },
    { left: 5.5 * 60, width: 30, tone: "work" as const },
  ];
  const ticks = [10, 11, 12, 13, 14, 15, 16];
  return (
    <section className="rounded-[28px] bg-surface p-5 shadow-[0_0_0_1px_rgba(236,234,228,0.08)] sm:p-6">
      <h2 className="font-display text-xl font-medium">How the math works</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        10:00–14:00 work, a 12:30–13:00 overlapping task, 13:00–15:00 more work, lunch 13:00–13:30
        inside that block, then a 15:00–15:30 gap and 15:30–16:00 wrap-up. Sleep at 16:00.
      </p>
      <p className="mt-3 text-sm">
        <span className="text-work">5h productive</span>
        <span className="mx-3 text-personal">30 min personal</span>
        <span className="text-buffer">30 min buffer</span>
        <span className="mx-3 text-muted">6h awake</span>
      </p>
      <div className="relative mt-5 mb-2 h-4 text-[10px] tabular-nums text-faint">
        {ticks.map((h, i) => (
          <span
            key={h}
            className={cn(
              "absolute",
              i === 0 ? "" : i === ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2",
            )}
            style={{ left: `${((h * 60 - start) / span) * 100}%` }}
          >
            {h > 12 ? `${h - 12}:00 PM` : h === 12 ? "12:00 PM" : `${h}:00 AM`}
          </span>
        ))}
      </div>
      <p className="mb-2 text-[10px] uppercase tracking-[0.16em] text-faint">
        Allocated time — overlaps unioned, personal wins
      </p>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-surface-2">
        {allocated.map((s, i) => (
          <span
            key={i}
            className={cn(
              "absolute top-0 h-2.5",
              s.tone === "work" && "bg-work",
              s.tone === "personal" && "bg-personal",
              s.tone === "buffer" && "bg-buffer",
            )}
            style={{ left: `${(s.left / span) * 100}%`, width: `${(s.width / span) * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-2 flex gap-4 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-work" /> Productive
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-personal" /> Personal / break
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-buffer" /> Buffer
        </span>
      </div>
      <p className="mt-5 mb-2 text-[10px] uppercase tracking-[0.16em] text-faint">Logged blocks</p>
      <div className="flex flex-col gap-1.5">
        {rows.map((r) => (
          <div key={r.name} className="flex items-center gap-3">
            <p className="w-32 shrink-0 truncate text-xs text-muted">{r.name}</p>
            <div className="relative h-3.5 min-w-0 flex-1 rounded-md bg-surface-2">
              <span
                className={cn(
                  "absolute top-0 h-3.5 rounded-md",
                  r.tone === "work" && "bg-work",
                  r.tone === "personal" && "bg-personal",
                )}
                style={{ left: `${(r.left / span) * 100}%`, width: `${(r.width / span) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-faint">
        A naive sum of work durations would be 7 hours. Hourline reports 5h of actual productive time
        because overlapping work is unioned and lunch is carved out.
      </p>
    </section>
  );
}
