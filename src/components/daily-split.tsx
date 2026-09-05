import { useState } from "react";
import { formatHm } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { DayTotals } from "@/lib/hour-math";
import { dayStatusLabel, dayStatusMarkClass } from "@/lib/day-status";

export type SplitDay = {
  iso: string;
  totals: DayTotals;
  cancelMin: number;
  cancelCount: number;
  pendingMin: number;
  pendingCount: number;
  workCount: number;
  personalCount: number;
  openCount: number;
  dayStatus?: string;
};

type Part = "work" | "personal" | "buffer" | "cancelled" | "pending";

function tasksLabel(n: number) {
  return `${n} task${n === 1 ? "" : "s"}`;
}

export function DailySplitChart({
  perDay,
  date,
  today,
  onSelectDay,
}: {
  perDay: SplitDay[];
  date: string;
  today: string;
  onSelectDay: (iso: string) => void;
}) {
  const [hover, setHover] = useState<{ iso: string; part: Part } | null>(null);
  const maxAwake = Math.max(
    1,
    ...perDay.map((d) => d.totals.awakeMin || d.totals.productiveMin + d.totals.personalMin),
  );
  const hoverDay = perDay.find((d) => d.iso === (hover?.iso ?? date));
  const hoverPart = hover?.part;

  return (
    <section className="rounded-[28px] bg-surface p-4 shadow-[0_0_0_1px_rgba(236,234,228,0.08)] sm:p-5">
      <h2 className="text-sm font-medium">Daily split</h2>
      <p className="mt-1 text-xs text-muted">
        Tap a column for that day. Hover a color for hours and counts. Open tasks today count until
        now.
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
              Productive {formatHm(hoverDay.totals.productiveMin)} · {tasksLabel(hoverDay.workCount)}
              {hoverDay.openCount
                ? hoverDay.iso === today
                  ? ` · ${hoverDay.openCount} open (counts until now)`
                  : ` · ${hoverDay.openCount} open (0h until an end)`
                : ""}
            </span>
          ) : hoverPart === "personal" ? (
            <span className="ml-3 text-personal">
              Personal {formatHm(hoverDay.totals.personalMin)} · {tasksLabel(hoverDay.personalCount)}
            </span>
          ) : hoverPart === "buffer" ? (
            <span className="ml-3 text-buffer">Buffer {formatHm(hoverDay.totals.bufferMin)}</span>
          ) : hoverPart === "cancelled" ? (
            <span className="ml-3 text-danger">
              Cancelled {formatHm(hoverDay.cancelMin)} · {tasksLabel(hoverDay.cancelCount)}
            </span>
          ) : hoverPart === "pending" ? (
            <span className="ml-3 text-pending">
              Pending {formatHm(hoverDay.pendingMin)} · {tasksLabel(hoverDay.pendingCount)}
            </span>
          ) : hoverDay.dayStatus && hoverDay.dayStatus !== "working" ? (
            <span className="ml-3">{dayStatusLabel(hoverDay.dayStatus)}</span>
          ) : (
            <span className="ml-3 text-muted">Hover a color on the bar</span>
          )}
        </p>
      ) : null}
      <div className="mt-6 flex h-44 items-end gap-[3px]" onMouseLeave={() => setHover(null)}>
        {perDay.map((d) => {
          const t = d.totals;
          const alloc = t.awakeMin || t.productiveMin + t.personalMin;
          const h = alloc ? Math.max(18, (alloc / maxAwake) * 100) : 4;
          const taken = Math.min(t.productiveMin, d.cancelMin + d.pendingMin);
          const liveWork = Math.max(0, t.productiveMin - taken);
          const pWork = alloc ? (liveWork / alloc) * 100 : 0;
          const pCancel = alloc ? (Math.min(d.cancelMin, t.productiveMin) / alloc) * 100 : 0;
          const pPend = alloc ? (Math.min(d.pendingMin, t.productiveMin) / alloc) * 100 : 0;
          const pPers = alloc ? (t.personalMin / alloc) * 100 : 0;
          const pBuf = t.awakeMin ? (t.bufferMin / t.awakeMin) * 100 : 0;
          const dayLabel = new Date(`${d.iso}T12:00:00`).toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
          });
          return (
            <button
              key={d.iso}
              type="button"
              className={cn("flex h-full min-w-0 flex-col items-center justify-end gap-1", d.iso === date && "opacity-100")}
              style={{ flex: "1 1 0" }}
              onClick={() => onSelectDay(d.iso)}
            >
              {d.dayStatus && d.dayStatus !== "working" ? (
                <span className={cn("h-1.5 w-1.5 rounded-full", dayStatusMarkClass(d.dayStatus))} />
              ) : (
                <span className="h-1.5 w-1.5" />
              )}
              <span
                className="relative flex w-full flex-col-reverse overflow-hidden rounded-[3px]"
                style={{ height: `${h}%` }}
              >
                <span
                  className="w-full bg-buffer"
                  style={{ height: t.bufferMin > 0 ? `${Math.max(pBuf, 8)}%` : 0 }}
                  onMouseEnter={() => setHover({ iso: d.iso, part: "buffer" })}
                />
                <span
                  className="w-full bg-personal"
                  style={{ height: t.personalMin > 0 ? `${Math.max(pPers, 8)}%` : 0 }}
                  onMouseEnter={() => setHover({ iso: d.iso, part: "personal" })}
                />
                <span
                  className="w-full bg-work"
                  style={{ height: liveWork > 0 ? `${Math.max(pWork, 8)}%` : 0 }}
                  onMouseEnter={() => setHover({ iso: d.iso, part: "work" })}
                />
                <span
                  className="w-full bg-danger"
                  style={{ height: d.cancelMin > 0 ? `${Math.max(pCancel, 8)}%` : 0 }}
                  onMouseEnter={() => setHover({ iso: d.iso, part: "cancelled" })}
                />
                <span
                  className="w-full bg-pending"
                  style={{
                    height: d.pendingMin > 0 ? `${Math.max(pPend, 8)}%` : 0,
                    minHeight: d.pendingCount > 0 && d.pendingMin === 0 ? 6 : undefined,
                  }}
                  onMouseEnter={() => setHover({ iso: d.iso, part: "pending" })}
                />
              </span>
              <span className="sr-only">{dayLabel}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-muted">
        <span>
          <span className="mr-1.5 inline-block size-2 rounded-sm bg-work" />
          Productive
        </span>
        <span>
          <span className="mr-1.5 inline-block size-2 rounded-sm bg-pending" />
          Pending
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
        <span>
          <span className="mr-1.5 inline-block size-2 rounded-sm bg-away-half" />
          Half
        </span>
        <span>
          <span className="mr-1.5 inline-block size-2 rounded-sm bg-away-off" />
          Off
        </span>
        <span>
          <span className="mr-1.5 inline-block size-2 rounded-sm bg-away-vac" />
          Vacation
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
  );
}