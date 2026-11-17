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

const head = "sticky top-0 bg-surface px-4 pb-3 text-left text-xs font-medium whitespace-nowrap text-muted";
const cell = "border-t border-border px-4 py-3 whitespace-nowrap";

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
    <div className="mt-4 max-w-full min-w-0">
      <p className="mb-2 text-xs text-muted">Swipe sideways. Each column stays on one line.</p>
      <div className="max-w-full overflow-x-auto overscroll-x-contain pb-3">
        <table className="w-max border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              <th className={cn(head, "sticky left-0 z-20 min-w-[6.5rem] bg-surface")}>{period}</th>
              <th className={cn(head, "min-w-[9.5rem]")}>Range</th>
              {showAway ? <th className={cn(head, "min-w-[4.5rem]")}>Away</th> : null}
              <th className={cn(head, "min-w-[4.5rem]")}>Done</th>
              <th className={cn(head, "min-w-[4.5rem]")}>Open</th>
              <th className={cn(head, "min-w-[5.5rem]")}>Pending</th>
              <th className={cn(head, "min-w-[6.5rem]")}>Cancelled</th>
              <th className={cn(head, "min-w-[6.5rem]")}>Productive</th>
              <th className={cn(head, "min-w-[6rem]")}>Personal</th>
              <th className={cn(head, "min-w-[6.5rem]")}>Travelled</th>
              <th className={cn(head, "min-w-[6rem]")}>Delivery</th>
              <th className={cn(head, "min-w-[5.5rem]")}>Buffer</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.key}
                className="cursor-pointer"
                onClick={() => onSelect(row.key)}
              >
                <td
                  className={cn(
                    cell,
                    "sticky left-0 z-10 min-w-[6.5rem] bg-surface font-medium",
                    row.on && "text-fg shadow-[inset_3px_0_0_#d7e4d6]",
                  )}
                >
                  {row.label}
                </td>
                <td className={cn(cell, "min-w-[9.5rem] text-muted")}>{row.range}</td>
                {showAway ? <td className={cn(cell, "tabular-nums")}>{row.away ?? 0}</td> : null}
                <td className={cn(cell, "tabular-nums")}>{row.done}</td>
                <td className={cn(cell, "tabular-nums")}>{row.open}</td>
                <td className={cn(cell, "tabular-nums text-pending")}>{row.pending}</td>
                <td className={cn(cell, "tabular-nums text-danger")}>{row.cancelled}</td>
                <td className={cn(cell, "tabular-nums text-work")}>{row.productive}</td>
                <td className={cn(cell, "tabular-nums text-personal")}>{row.personal}</td>
                <td className={cn(cell, "tabular-nums text-travel")}>{row.travelled}</td>
                <td className={cn(cell, "tabular-nums text-delivery")}>{row.delivery}</td>
                <td className={cn(cell, "tabular-nums text-buffer")}>{row.buffer}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
