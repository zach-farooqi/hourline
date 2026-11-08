import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, monthDays } from "@/lib/utils";
import { useDesignStore } from "@/lib/design-store";
import { dayStatusMarkClass } from "@/lib/day-status";
import type { DayStatus } from "@/lib/mock";

function markClass(status: DayStatus | "empty"): string {
  if (status === "working") return "text-away-work";
  if (status === "half") return "text-away-half";
  if (status === "off") return "text-away-off";
  if (status === "empty") return "text-away-empty";
  return "text-away-vac";
}

function dotClass(status: DayStatus | "empty"): string {
  if (status === "empty") return "bg-away-empty";
  return dayStatusMarkClass(status);
}

export function DayCalendar({
  value,
  personId,
  onChange,
}: {
  value: string;
  personId: string;
  onChange: (iso: string) => void;
}) {
  const bounds = useDesignStore((s) => s.bounds);
  const tasks = useDesignStore((s) => s.tasks);
  const [vy, vm] = value.split("-").map(Number);
  const [year, setYear] = useState(vy || 2026);
  const [month, setMonth] = useState(vm || 1);
  const days = monthDays(year, month);
  const first = new Date(year, month - 1, 1);
  const pad = (first.getDay() + 6) % 7;
  const label = first.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  function shift(delta: number) {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
  }

  function mark(iso: string): DayStatus | "empty" {
    const bound = bounds.find((b) => b.personId === personId && b.date === iso);
    if (bound?.dayStatus === "off" || bound?.dayStatus === "vacation" || bound?.dayStatus === "half") {
      return bound.dayStatus;
    }
    if (bound?.dayStatus === "working") return "working";
    const logged = Boolean(bound?.wake) || tasks.some((t) => t.personId === personId && t.date === iso && t.start);
    return logged ? "working" : "empty";
  }

  return (
    <div className="rounded-2xl bg-surface-2 p-3 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className="grid size-10 place-items-center" onClick={() => shift(-1)} aria-label="Previous month">
          <ChevronLeft className="size-4" />
        </button>
        <p className="text-sm font-medium">{label}</p>
        <button type="button" className="grid size-10 place-items-center" onClick={() => shift(1)} aria-label="Next month">
          <ChevronRight className="size-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wide text-faint">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
          <span key={d} className="py-1">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: pad }).map((_, i) => (
          <span key={`p-${i}`} />
        ))}
        {days.map((iso) => {
          const on = iso === value;
          const status = mark(iso);
          const n = Number(iso.slice(8));
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onChange(iso)}
              className={cn(
                "relative grid h-11 place-items-center rounded-full text-sm tabular-nums",
                on ? "bg-accent text-accent-fg" : markClass(status),
              )}
            >
              {n}
              <span className={cn("absolute bottom-1 size-1.5 rounded-full", dotClass(status))} />
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
        <span><span className="mr-1 inline-block size-1.5 rounded-full bg-away-work" />Working</span>
        <span><span className="mr-1 inline-block size-1.5 rounded-full bg-away-half" />Half</span>
        <span><span className="mr-1 inline-block size-1.5 rounded-full bg-away-off" />Off</span>
        <span><span className="mr-1 inline-block size-1.5 rounded-full bg-away-vac" />Vacation</span>
        <span><span className="mr-1 inline-block size-1.5 rounded-full bg-away-empty" />No entry</span>
      </div>
    </div>
  );
}
