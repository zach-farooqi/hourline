import { useEffect, useRef } from "react";
import { useDesignStore, viewerId } from "@/lib/design-store";
import { exportPersonDay, exportPersonMonth, exportTeamMonth } from "@/lib/export-report";

export function DownloadMenu({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const tab = useDesignStore((s) => s.tab);
  const date = useDesignStore((s) => s.date);
  const roleView = useDesignStore((s) => s.roleView);
  const drillPersonId = useDesignStore((s) => s.drillPersonId);
  const people = useDesignStore((s) => s.people);
  const tasks = useDesignStore((s) => s.tasks);
  const bounds = useDesignStore((s) => s.bounds);
  const categories = useDesignStore((s) => s.categories);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open, onClose]);

  if (!open) return null;

  const me = viewerId(roleView);
  const personId = roleView === "ceo" && drillPersonId ? drillPersonId : me;
  const person = people.find((p) => p.id === personId);
  const monthLabel = new Date(`${date.slice(0, 7)}-01T12:00:00`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const payload = { person: person!, date, tasks, bounds, categories };

  const items =
    tab === "team"
      ? [
          {
            label: `Team month PDF · ${monthLabel}`,
            run: () => exportTeamMonth({ date, people, tasks, bounds, categories, kind: "pdf" }),
          },
          {
            label: `Team month CSV · ${monthLabel}`,
            run: () => exportTeamMonth({ date, people, tasks, bounds, categories, kind: "csv" }),
          },
        ]
      : tab === "today"
        ? [
            {
              label: `This day PDF · ${person?.name} · ${date}`,
              run: () => exportPersonDay({ ...payload, kind: "pdf" }),
            },
            {
              label: `This day CSV · ${person?.name}`,
              run: () => exportPersonDay({ ...payload, kind: "csv" }),
            },
          ]
        : [
            {
              label: `This month PDF · ${person?.name} · ${monthLabel}`,
              run: () => exportPersonMonth({ ...payload, kind: "pdf" }),
            },
            {
              label: `This month CSV · ${person?.name}`,
              run: () => exportPersonMonth({ ...payload, kind: "csv" }),
            },
          ];

  return (
    <div
      ref={ref}
      className="absolute top-12 right-0 z-50 w-80 rounded-2xl bg-surface p-2 shadow-[0_0_0_1px_rgba(236,234,228,0.12)]"
    >
      <p className="px-3 py-2 text-[11px] uppercase tracking-[0.14em] text-faint">
        Download this page
      </p>
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm hover:bg-surface-2"
          onClick={() => {
            item.run();
            onClose();
          }}
        >
          {item.label}
        </button>
      ))}
      <p className="px-3 py-2 text-[11px] text-faint">
        PDF opens the print dialog — choose Save as PDF. CSV downloads a file. Nothing is stored.
      </p>
    </div>
  );
}
