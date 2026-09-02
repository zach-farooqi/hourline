import { useState } from "react";
import { Button, Chip } from "@/components/ui";
import { exportPersonMonth } from "@/lib/export-report";
import { LedgerStat, LoggedGantt, engineTasks } from "@/components/day-map";
import { computeDayTotals, cancelledWorkMinutes, parseHm, type DayTotals } from "@/lib/hour-math";
import { useDesignStore } from "@/lib/design-store";
import {
  formatClock,
  formatHm,
  isoFromDate,
  monthDays,
  nowHm,
  startOfWeekMonday,
  todayIso,
} from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Category, Task } from "@/lib/mock";
import { taskTone } from "@/lib/mock";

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

export function DashboardScreen({ personId }: { personId: string }) {
  const tasks = useDesignStore((s) => s.tasks);
  const bounds = useDesignStore((s) => s.bounds);
  const categories = useDesignStore((s) => s.categories);
  const statuses = useDesignStore((s) => s.statuses);
  const date = useDesignStore((s) => s.date);
  const setDate = useDesignStore((s) => s.setDate);
  const setTab = useDesignStore((s) => s.setTab);
  const people = useDesignStore((s) => s.people);
  const person = people.find((p) => p.id === personId);
  const mine = tasks.filter((t) => t.personId === personId);
  const [y, m] = date.split("-").map(Number);
  const year = y || 2026;
  const month = m || 8;
  const days = monthDays(year, month);
  const clock = nowHm();
  const nowMin = parseHm(clock);
  const today = todayIso();

  function totalsOn(iso: string): DayTotals {
    const dayTasks = mine.filter((t) => t.date === iso);
    const bound = bounds.find((b) => b.personId === personId && b.date === iso);
    return computeDayTotals(
      engineTasks(dayTasks, categories, statuses),
      { wake: bound?.wake ?? null, sleep: bound?.sleep ?? null },
      { nowMin, isToday: iso === today },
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

  function tasksLabel(n: number) {
    return `${n} task${n === 1 ? "" : "s"}`;
  }

  const perDay = days.map((iso) => ({ iso, totals: totalsOn(iso) }));
  const monthTotals = perDay.reduce((acc, d) => addTotals(acc, d.totals), emptyTotals());
  const monthTasks = mine.filter((t) => t.date.startsWith(`${year}-${String(month).padStart(2, "0")}`));
  const workCount = monthTasks.filter(
    (t) => categories.find((c) => c.id === t.categoryId)?.kind === "work",
  ).length;
  const completed = monthTasks.filter((t) => statuses.find((s) => s.id === t.statusId)?.name === "Completed").length;
  const inProg = monthTasks.filter((t) => statuses.find((s) => s.id === t.statusId)?.name === "In Progress").length;
  const pending = monthTasks.filter((t) => statuses.find((s) => s.id === t.statusId)?.name === "Pending").length;
  const cancelled = monthTasks.filter((t) => statuses.find((s) => s.id === t.statusId)?.name === "Cancelled").length;
  const maxAwake = Math.max(
    1,
    ...perDay.map((d) => d.totals.awakeMin || d.totals.productiveMin + d.totals.personalMin),
  );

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

  const selectedTasks = mine.filter((t) => t.date === date);
  const selectedBound = bounds.find((b) => b.personId === personId && b.date === date);
  const selectedTotals = totalsOn(date);
  const selectedWeek = weeks.find((wk) => date >= wk.start && date <= wk.end) ?? weeks[weeks.length - 1];
  const [hover, setHover] = useState<{
    iso: string;
    part: "work" | "personal" | "buffer" | "cancelled";
  } | null>(null);
  const hoverDay = perDay.find((d) => d.iso === (hover?.iso ?? date));
  const hoverPart = hover?.part;

  return (
    <div className="flex flex-col gap-8 pb-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[11px] uppercase tracking-[0.2em] text-faint">Monthly ledger</p>
          <h1 className="font-display mt-2 text-[2.6rem] leading-none font-medium tracking-tight sm:text-5xl">
            {monthLabel}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Productive hours are the union of work blocks minus any personal or break time sitting
            inside them. Overlaps never double-count. Gaps between logged work become buffer.
          </p>
        </div>
        <p className="pt-8 text-sm tabular-nums text-muted">
          {days[0]} → {days[days.length - 1]}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
          label="Buffer"
          value={formatHm(monthTotals.bufferMin)}
          hint="Unallocated awake time"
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

      <section className="rounded-[28px] bg-surface p-5 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]">
        <h2 className="text-sm font-medium">Daily split</h2>
        <p className="mt-1 text-xs text-muted">
          Hover a color: hours and task count. Cancelled minutes are also inside Productive.
        </p>
        {hoverDay ? (
          <p className="mt-3 text-sm tabular-nums">
            <span className="text-fg">
              {new Date(`${hoverDay.iso}T12:00:00`).toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>
            {hoverPart === "work" ? (
              <span className="ml-3 text-work">
                Productive {formatHm(hoverDay.totals.productiveMin)} · {tasksLabel(productiveCountOn(hoverDay.iso))}
              </span>
            ) : hoverPart === "personal" ? (
              <span className="ml-3 text-personal">
                Personal {formatHm(hoverDay.totals.personalMin)} · {tasksLabel(personalCountOn(hoverDay.iso))}
              </span>
            ) : hoverPart === "buffer" ? (
              <span className="ml-3 text-buffer">Buffer {formatHm(hoverDay.totals.bufferMin)}</span>
            ) : hoverPart === "cancelled" ? (
              <span className="ml-3 text-danger">
                Cancelled {formatHm(cancelledMinOn(hoverDay.iso))} · {tasksLabel(cancelledCountOn(hoverDay.iso))}
              </span>
            ) : (
              <span className="ml-3 text-muted">Hover a color on the bar</span>
            )}
          </p>
        ) : null}
        <div
          className="mt-6 flex h-44 items-end gap-[3px]"
          onMouseLeave={() => setHover(null)}
        >
          {perDay.map((d) => {
            const t = d.totals;
            const alloc = t.awakeMin || t.productiveMin + t.personalMin;
            const h = alloc ? Math.max(18, (alloc / maxAwake) * 100) : 4;
            const cancelMin = Math.min(cancelledMinOn(d.iso), t.productiveMin);
            const liveWork = Math.max(0, t.productiveMin - cancelMin);
            const pWork = alloc ? (liveWork / alloc) * 100 : 0;
            const pCancel = alloc ? (cancelMin / alloc) * 100 : 0;
            const pPers = alloc ? (t.personalMin / alloc) * 100 : 0;
            const pBuf = t.awakeMin ? (t.bufferMin / t.awakeMin) * 100 : 0;
            const selected = d.iso === date;
            const dayLabel = new Date(`${d.iso}T12:00:00`).toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
            });
            return (
              <button
                key={d.iso}
                type="button"
                aria-label={`${dayLabel}, productive ${formatHm(t.productiveMin)}, personal ${formatHm(t.personalMin)}, buffer ${formatHm(t.bufferMin)}`}
                className={cn("flex h-full min-w-0 items-end", selected && "opacity-100")}
                style={{ flex: "1 1 0" }}
                onClick={() => setDate(d.iso)}
              >
                <span
                  className="flex w-full flex-col-reverse overflow-hidden rounded-[3px]"
                  style={{ height: `${h}%` }}
                >
                  <span
                    className="w-full bg-buffer"
                    title={`${dayLabel} · Buffer ${formatHm(t.bufferMin)}`}
                    style={{
                      height: t.bufferMin > 0 ? `${Math.max(pBuf, 8)}%` : 0,
                      minHeight: t.bufferMin > 0 ? 10 : 0,
                    }}
                    onMouseEnter={() => setHover({ iso: d.iso, part: "buffer" })}
                  />
                  <span
                    className="w-full bg-personal"
                    title={`${dayLabel} · Personal ${formatHm(t.personalMin)} · ${tasksLabel(personalCountOn(d.iso))}`}
                    style={{
                      height: t.personalMin > 0 ? `${Math.max(pPers, 8)}%` : 0,
                      minHeight: t.personalMin > 0 ? 10 : 0,
                    }}
                    onMouseEnter={() => setHover({ iso: d.iso, part: "personal" })}
                  />
                  <span
                    className="w-full bg-work"
                    title={`${dayLabel} · Productive ${formatHm(t.productiveMin)} · ${tasksLabel(productiveCountOn(d.iso))}`}
                    style={{
                      height: liveWork > 0 ? `${Math.max(pWork, 8)}%` : 0,
                      minHeight: liveWork > 0 ? 10 : 0,
                    }}
                    onMouseEnter={() => setHover({ iso: d.iso, part: "work" })}
                  />
                  <span
                    className="w-full bg-danger"
                    title={`${dayLabel} · Cancelled ${formatHm(cancelMin)} · ${tasksLabel(cancelledCountOn(d.iso))}`}
                    style={{
                      height: cancelMin > 0 ? `${Math.max(pCancel, 8)}%` : 0,
                      minHeight: cancelMin > 0 ? 10 : 0,
                    }}
                    onMouseEnter={() => setHover({ iso: d.iso, part: "cancelled" })}
                  />
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-muted">
          <span>
            <span className="mr-1.5 inline-block size-2 rounded-sm bg-work" />
            Productive
          </span>
          <span>
            <span className="mr-1.5 inline-block size-2 rounded-sm bg-danger" />
            Cancelled
          </span>
          <span>
            <span className="mr-1.5 inline-block size-2 rounded-sm bg-personal" />
            Personal
          </span>
          <span>
            <span className="mr-1.5 inline-block size-2 rounded-sm bg-buffer" />
            Buffer
          </span>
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
              <th className="pb-2 font-medium">Done</th>
              <th className="pb-2 font-medium">Open</th>
              <th className="pb-2 font-medium">Cancelled</th>
              <th className="pb-2 font-medium">Productive</th>
              <th className="pb-2 font-medium">Personal</th>
              <th className="pb-2 font-medium">Buffer</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((wk) => {
              const tot = wk.days.reduce((acc, iso) => addTotals(acc, totalsOn(iso)), emptyTotals());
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
              const on = selectedWeek?.label === wk.label;
              return (
                <tr
                  key={wk.label}
                  className={cn("border-t border-border", on && "bg-surface-2/60")}
                >
                  <td className="py-3 font-medium">{wk.label}</td>
                  <td className="py-3 text-muted">{wk.range}</td>
                  <td className="py-3 tabular-nums">{done}</td>
                  <td className="py-3 tabular-nums">{open}</td>
                  <td className="py-3 tabular-nums text-danger">{cancelledWk}</td>
                  <td className="py-3 tabular-nums text-work">{formatHm(tot.productiveMin)}</td>
                  <td className="py-3 tabular-nums text-personal">{formatHm(tot.personalMin)}</td>
                  <td className="py-3 tabular-nums text-buffer">{formatHm(tot.bufferMin)}</td>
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
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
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
                    "min-h-16 min-w-16 flex-1 rounded-2xl px-3 py-2 text-center",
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
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <LedgerStat label="Productive" value={formatHm(selectedTotals.productiveMin)} tone="work" />
          <LedgerStat label="Personal" value={formatHm(selectedTotals.personalMin)} tone="personal" />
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
    <li className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-3 text-sm">
      <span className="tabular-nums text-muted">
        {formatClock(task.start)}
        {task.end ? ` – ${formatClock(task.end)}` : " – now"}
      </span>
      <span className="min-w-0 flex-1 font-medium">{task.name}</span>
      <span className="flex gap-1.5">
        <Chip>{cat?.name}</Chip>
        <Chip className={st?.name === "Cancelled" ? "bg-danger/20 text-danger" : undefined}>
          {st?.name}
        </Chip>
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
