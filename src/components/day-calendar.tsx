import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, monthDays } from "@/lib/utils";

export function DayCalendar({
  value,
  onChange,
}: {
  value: string;
  onChange: (iso: string) => void;
}) {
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
          const n = Number(iso.slice(8));
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onChange(iso)}
              className={cn(
                "grid h-10 place-items-center rounded-full text-sm tabular-nums",
                on ? "bg-accent text-accent-fg" : "text-fg hover:bg-surface",
              )}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}