import { cn } from "@/lib/utils";

export type BreakdownRow = {
  key: string;
  label: string;
  range: string;
  on: boolean;
  away?: number;
  done: number;
  open: number;
  pending: number;
  cancelled: number;
  productive: string;
  personal: string;
  travelled: string;
  delivery: string;
  buffer: string;
};

export function BreakdownList({
  rows,
  period,
  showAway,
  onSelect,
}: {
  rows: BreakdownRow[];
  period: string;
  showAway?: boolean;
  onSelect: (key: string) => void;
}) {
  return (
    <>
      <ul className="mt-4 flex flex-col gap-3 lg:hidden">
        {rows.map((row) => (
          <li key={row.key}>
            <button
              type="button"
              onClick={() => onSelect(row.key)}
              className={cn(
                "w-full rounded-2xl bg-bg px-4 py-4 text-left",
                row.on && "shadow-[0_0_0_1px_rgba(236,234,228,0.35)]",
              )}
            >
              <span className="flex items-start justify-between gap-4">
                <span className="text-base font-medium">{row.label}</span>
                <span className="shrink-0 text-right text-sm text-muted">{row.range}</span>
              </span>
              <span className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                {showAway ? <Pair label="Away" value={String(row.away ?? 0)} /> : null}
                <Pair label="Done" value={String(row.done)} />
                <Pair label="Open" value={String(row.open)} />
                <Pair label="Pending" value={String(row.pending)} tone="text-pending" />
                <Pair label="Cancelled" value={String(row.cancelled)} tone="text-danger" />
                <Pair label="Productive" value={row.productive} tone="text-work" />
                <Pair label="Personal" value={row.personal} tone="text-personal" />
                <Pair label="Travelled" value={row.travelled} tone="text-travel" />
                <Pair label="Delivery" value={row.delivery} tone="text-delivery" />
                <Pair label="Buffer" value={row.buffer} tone="text-buffer" />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-4 hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[1080px] border-separate border-spacing-0 text-left text-sm whitespace-nowrap">
          <thead className="text-xs text-faint">
            <tr>
              <th className="px-3 pb-3 font-medium">{period}</th>
              <th className="px-3 pb-3 font-medium">Range</th>
              {showAway ? <th className="px-3 pb-3 font-medium">Away</th> : null}
              <th className="px-3 pb-3 font-medium">Done</th>
              <th className="px-3 pb-3 font-medium">Open</th>
              <th className="px-3 pb-3 font-medium">Pending</th>
              <th className="px-3 pb-3 font-medium">Cancelled</th>
              <th className="px-3 pb-3 font-medium">Productive</th>
              <th className="px-3 pb-3 font-medium">Personal</th>
              <th className="px-3 pb-3 font-medium">Travelled</th>
              <th className="px-3 pb-3 font-medium">Delivery</th>
              <th className="px-3 pb-3 font-medium">Buffer</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.key}
                className={cn("cursor-pointer", row.on && "bg-surface-2/70")}
                onClick={() => onSelect(row.key)}
              >
                <td className="border-t border-border px-3 py-3 font-medium">{row.label}</td>
                <td className="border-t border-border px-3 py-3 text-muted">{row.range}</td>
                {showAway ? (
                  <td className="border-t border-border px-3 py-3 tabular-nums">{row.away ?? 0}</td>
                ) : null}
                <td className="border-t border-border px-3 py-3 tabular-nums">{row.done}</td>
                <td className="border-t border-border px-3 py-3 tabular-nums">{row.open}</td>
                <td className="border-t border-border px-3 py-3 tabular-nums text-pending">{row.pending}</td>
                <td className="border-t border-border px-3 py-3 tabular-nums text-danger">{row.cancelled}</td>
                <td className="border-t border-border px-3 py-3 tabular-nums text-work">{row.productive}</td>
                <td className="border-t border-border px-3 py-3 tabular-nums text-personal">{row.personal}</td>
                <td className="border-t border-border px-3 py-3 tabular-nums text-travel">{row.travelled}</td>
                <td className="border-t border-border px-3 py-3 tabular-nums text-delivery">{row.delivery}</td>
                <td className="border-t border-border px-3 py-3 tabular-nums text-buffer">{row.buffer}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Pair({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <span className="flex items-baseline justify-between gap-3">
      <span className="text-muted">{label}</span>
      <span className={cn("tabular-nums", tone)}>{value}</span>
    </span>
  );
}
