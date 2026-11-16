import {
  allocatedTimeline,
  awakeSpan,
  spanForTask,
  type DayTask,
  type DayTotals,
} from "@/lib/hour-math";
import { taskTone, type Category, type Task } from "@/lib/mock";
import { cn, formatClock, formatHm, padTime } from "@/lib/utils";

export function engineTasks(
  tasks: Task[],
  categories: Category[],
  statuses?: { id: string; name: string }[],
): DayTask[] {
  return tasks.map((task) => ({
    categoryKind: task.kind ?? categories.find((c) => c.id === task.categoryId)?.kind ?? "work",
    status: statuses?.find((s) => s.id === task.statusId)?.name ?? "",
    start: task.start,
    end: task.end,
  }));
}

export function HourAxis({ start, end }: { start: number; end: number }) {
  const span = Math.max(1, end - start);
  const hours = span / 60;
  const stepHrs = hours <= 8 ? 1 : hours <= 14 ? 2 : 3;
  const step = stepHrs * 60;
  const ticks: number[] = [start];
  let t = Math.ceil((start + 1) / step) * step;
  for (; t < end - 20; t += step) ticks.push(t);
  ticks.push(end);
  return (
    <div className="relative mb-3 h-4 text-[10px] tabular-nums text-faint">
      {ticks.map((tick, i) => (
        <span
          key={`${tick}-${i}`}
          className={cn(
            "absolute",
            i === 0 ? "translate-x-0" : i === ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2",
          )}
          style={{ left: `${((tick - start) / span) * 100}%` }}
        >
          {formatClock(padTime(tick))}
        </span>
      ))}
    </div>
  );
}

export function AllocatedBar({
  tasks,
  categories,
  wake,
  sleep,
  nowMin,
  isToday,
  hideCaption,
  hideLegend,
}: {
  tasks: Task[];
  categories: Category[];
  wake: string | null;
  sleep: string | null;
  nowMin: number;
  isToday: boolean;
  hideCaption?: boolean;
  hideLegend?: boolean;
}) {
  const engine = engineTasks(tasks, categories);
  const bounds = { wake, sleep };
  const opts = { nowMin, isToday };
  const window = awakeSpan(engine, bounds, opts);
  const segs = allocatedTimeline(engine, bounds, opts);
  if (!window) {
    return <div className="h-2.5 rounded-full bg-surface-2" />;
  }
  const span = Math.max(1, window.end - window.start);
  return (
    <div>
      {hideCaption ? null : (
        <p className="mb-2 text-[10px] uppercase tracking-[0.16em] text-faint">
          Allocated time — overlaps unioned, personal wins
        </p>
      )}
      <div className="flex h-2.5 overflow-hidden rounded-full bg-surface-2">
        {segs.map((s, i) => (
          <span
            key={i}
            className={cn(
              s.tone === "work" && "bg-work",
              s.tone === "personal" && "bg-personal",
              s.tone === "travel" && "bg-travel",
              s.tone === "delivery" && "bg-delivery",
              s.tone === "buffer" && "bg-buffer",
            )}
            style={{ width: `${((s.end - s.start) / span) * 100}%` }}
          />
        ))}
      </div>
      {hideLegend ? null : (
        <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-work" /> Productive
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-personal" /> Personal / break
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-travel" /> Time travelled
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-delivery" /> Delivery
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-buffer" /> Buffer
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-danger" /> Cancelled (still counts)
          </span>
        </div>
      )}
    </div>
  );
}

export function LoggedGantt({
  tasks,
  categories,
  statuses,
  wake,
  sleep,
  nowMin,
  isToday,
}: {
  tasks: Task[];
  categories: Category[];
  statuses?: { id: string; name: string }[];
  wake: string | null;
  sleep: string | null;
  nowMin: number;
  isToday: boolean;
}) {
  const engine = engineTasks(tasks, categories);
  const window = awakeSpan(engine, { wake, sleep }, { nowMin, isToday });
  const start = window?.start ?? 0;
  const end = window?.end ?? start + 1;
  const span = Math.max(1, end - start);
  const rows = tasks.filter((t) => t.start);

  const hours = span / 60;
  const minWidth = Math.max(560, Math.ceil(hours) * 72);

  return (
    <div className="mt-5">
      <p className="mb-2 text-[10px] uppercase tracking-[0.16em] text-faint">
        Allocated time — overlaps unioned, personal wins
      </p>
      <div className="overflow-x-auto pb-2">
        <div style={{ minWidth }}>
          <div className="flex items-center gap-3">
            <span className="w-28 shrink-0" />
            <div className="min-w-0 flex-1">
              <HourAxis start={start} end={end} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <p className="w-28 shrink-0 truncate text-xs text-muted">Day union</p>
            <div className="min-w-0 flex-1">
              <AllocatedBar
                tasks={tasks}
                categories={categories}
                wake={wake}
                sleep={sleep}
                nowMin={nowMin}
                isToday={isToday}
                hideCaption
                hideLegend
              />
            </div>
          </div>
          <p className="mt-5 mb-2 text-[10px] uppercase tracking-[0.16em] text-faint">
            Logged blocks — same clock as the bar above
          </p>
          <div className="flex flex-col gap-1.5">
            {rows.map((task) => {
              const cat = categories.find((c) => c.id === task.categoryId);
              const iv = spanForTask(task.start, task.end, { nowMin, isToday });
              if (!iv) return null;
              const left = ((iv.start - start) / span) * 100;
              const rawWidth = ((iv.end - iv.start) / span) * 100;
              const clampedLeft = Math.min(100, Math.max(0, left));
              const width = Math.max(1.2, Math.min(100 - clampedLeft, rawWidth));
              const tone = taskTone(task, cat);
              const cancelled = statuses?.find((s) => s.id === task.statusId)?.name === "Cancelled";
              return (
                <div key={task.id} className="flex items-center gap-3">
                  <p className="w-28 shrink-0 truncate text-xs text-muted">{task.name}</p>
                  <div className="relative h-4 min-w-0 flex-1 rounded-md bg-surface-2">
                    <span
                      className={cn(
                        "absolute top-0 h-4 rounded-md",
                        cancelled
                          ? "bg-danger"
                          : tone === "work"
                            ? "bg-work"
                            : tone === "personal"
                              ? "bg-personal"
                              : tone === "travel"
                                ? "bg-travel"
                                : tone === "delivery"
                                  ? "bg-delivery"
                                  : "bg-buffer",
                      )}
                      style={{
                        left: `${clampedLeft}%`,
                        width: `${width}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-work" /> Productive
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-personal" /> Personal / break
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-travel" /> Time travelled
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-delivery" /> Delivery
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-buffer" /> Buffer
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-danger" /> Cancelled (still counts)
        </span>
      </div>
    </div>
  );
}

export function LedgerStat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "work" | "personal" | "buffer" | "travel" | "delivery";
}) {
  return (
    <div className="rounded-[22px] bg-surface px-5 py-4 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]">
      <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{label}</p>
      <p
        className={cn(
          "font-display mt-2 text-3xl tabular-nums tracking-tight",
          tone === "work" && "text-work",
          tone === "personal" && "text-personal",
          tone === "travel" && "text-travel",
          tone === "delivery" && "text-delivery",
          tone === "buffer" && "text-buffer",
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-faint">{hint}</p> : null}
    </div>
  );
}

export function totalsHint(_totals: DayTotals): string {
  return formatHm(_totals.productiveMin);
}
