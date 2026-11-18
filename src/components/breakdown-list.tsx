import type { ReactNode } from "react";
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
      <ul className="mt-4 flex flex-col gap-3 xl:hidden">
        {rows.map((row) => (
          <li key={row.key}>
            <button
              type="button"
              onClick={() => onSelect(row.key)}
              className={cn(
                "w-full rounded-2xl bg-bg px-4 py-4 text-left",
                row.on && "shadow-[inset_3px_0_0_#d7e4d6]",
              )}
            >
              <span className="flex items-baseline justify-between gap-4">
                <span className="text-base font-medium">{row.label}</span>
                <span className="shrink-0 text-sm whitespace-nowrap text-muted">{row.range}</span>
              </span>
              <span className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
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

      <div className="mt-4 hidden max-w-full overflow-x-auto pb-2 xl:block">
        <table className="w-max border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              <Th>{period}</Th>
              <Th>Range</Th>
              {showAway ? <Th>Away</Th> : null}
              <Th>Done</Th>
              <Th>Open</Th>
              <Th>Pending</Th>
              <Th>Cancelled</Th>
              <Th>Productive</Th>
              <Th>Personal</Th>
              <Th>Travelled</Th>
              <Th>Delivery</Th>
              <Th>Buffer</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="cursor-pointer" onClick={() => onSelect(row.key)}>
                <Td className={cn("font-medium", row.on && "shadow-[inset_3px_0_0_#d7e4d6]")}>{row.label}</Td>
                <Td className="text-muted">{row.range}</Td>
                {showAway ? <Td>{row.away ?? 0}</Td> : null}
                <Td>{row.done}</Td>
                <Td>{row.open}</Td>
                <Td className="text-pending">{row.pending}</Td>
                <Td className="text-danger">{row.cancelled}</Td>
                <Td className="text-work">{row.productive}</Td>
                <Td className="text-personal">{row.personal}</Td>
                <Td className="text-travel">{row.travelled}</Td>
                <Td className="text-delivery">{row.delivery}</Td>
                <Td className="text-buffer">{row.buffer}</Td>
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
    <span className="flex items-baseline justify-between gap-3 border-t border-border pt-2">
      <span className="text-sm text-muted">{label}</span>
      <span className={cn("text-sm whitespace-nowrap tabular-nums", tone)}>{value}</span>
    </span>
  );
}

function Th({ children }: { children: string }) {
  return <th className="px-4 pb-3 text-left text-sm font-medium whitespace-nowrap text-muted">{children}</th>;
}

function Td({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <td className={cn("border-t border-border px-4 py-3 whitespace-nowrap tabular-nums", className)}>{children}</td>
  );
}
