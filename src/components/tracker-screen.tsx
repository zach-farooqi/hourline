import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Pause, Play, Plus, Trash2 } from "lucide-react";
import { LedgerStat, LoggedGantt, engineTasks } from "@/components/day-map";
import { DayCalendar } from "@/components/day-calendar";
import { Button, Chip, statusChipClass } from "@/components/ui";
import { CategoryMenu, MenuOpenScope, StatusMenu } from "@/components/category-menu";
import { computeDayTotals, parseHm, spanForTask, withDayStatus } from "@/lib/hour-math";
import { taskTone, type CategoryKind, type Task } from "@/lib/mock";
import { DAY_STATUS_OPTIONS, dayStatusOf } from "@/lib/day-status";
import { useDesignStore } from "@/lib/design-store";
import { cn, formatClock, formatHm, nowHm, todayIso } from "@/lib/utils";

function shiftDate(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function prettyLong(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function TrackerScreen({ personId }: { personId: string }) {
  const date = useDesignStore((s) => s.date);
  const setDate = useDesignStore((s) => s.setDate);
  const tasks = useDesignStore((s) => s.tasks);
  const bounds = useDesignStore((s) => s.bounds);
  const people = useDesignStore((s) => s.people);
  const categories = useDesignStore((s) => s.categories);
  const statuses = useDesignStore((s) => s.statuses);
  const holdTask = useDesignStore((s) => s.holdTask);
  const resumeTask = useDesignStore((s) => s.resumeTask);
  const upsertTask = useDesignStore((s) => s.upsertTask);
  const setBound = useDesignStore((s) => s.setBound);
  const setAwayRange = useDesignStore((s) => s.setAwayRange);
  const promoteAdmin = useDesignStore((s) => s.promoteAdmin);
  const isLead = useDesignStore((s) => s.isLead);
  const meId = useDesignStore((s) => s.meId);
  const person = people.find((p) => p.id === personId);
  const dayTasks = tasks.filter((t) => t.personId === personId && t.date === date);
  const bound = bounds.find((b) => b.personId === personId && b.date === date);
  const wake = bound?.wake ?? null;
  const sleep = bound?.sleep ?? null;
  const isToday = date === todayIso();
  const clock = nowHm();
  const nowMin = parseHm(clock);
  const catMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories],
  );
  const stMap = useMemo(
    () => Object.fromEntries(statuses.map((s) => [s.id, s])),
    [statuses],
  );
  const engine = engineTasks(dayTasks, categories);
  const rawTotals = useMemo(
    () =>
      computeDayTotals(engine, { wake, sleep }, { nowMin, isToday }),
    [engine, wake, sleep, nowMin, isToday],
  );
  const dayStatus = dayStatusOf(bound?.dayStatus);
  const totals = withDayStatus(rawTotals, dayStatus);
  const [editing, setEditing] = useState<Task | null>(null);
  const [calOpen, setCalOpen] = useState(false);
  const [rangeEnd, setRangeEnd] = useState(date);
  const viewingOther = isLead && personId !== meId;
  const taskCategories = categories.filter((c) => c.kind !== "wake" && c.kind !== "sleep");

  function startNewTask() {
    const work = categories.find((c) => c.kind === "work");
    const prog = statuses.find((s) => s.name === "In Progress");
    setEditing({
      id: crypto.randomUUID(),
      personId,
      date,
      name: "",
      categoryId: work?.id ?? categories[0]?.id ?? "",
      statusId: prog?.id ?? statuses[0]?.id ?? "",
      start: nowHm(),
      end: null,
      notes: "",
    });
  }

  const listed = [...dayTasks].sort((a, b) => (a.start ?? "").localeCompare(b.start ?? ""));

  return (
    <div className="flex flex-col gap-5 pb-10">
      <header className="flex items-center gap-3">
        <button
          type="button"
          className="grid size-11 place-items-center rounded-full bg-surface"
          aria-label="Previous day"
          onClick={() => setDate(shiftDate(date, -1))}
        >
          <ChevronLeft className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-[0.2em] text-faint">Daily tracker</p>
          <button type="button" className="text-left" onClick={() => setCalOpen((o) => !o)}>
            <h1 className="font-display text-[1.45rem] leading-tight font-medium tracking-tight sm:text-4xl">
              {prettyLong(date)}
            </h1>
            <span className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
              <CalendarDays className="size-3.5" />
              Jump to date
            </span>
          </button>
        </div>
        <button
          type="button"
          className="grid size-11 place-items-center rounded-full bg-surface"
          aria-label="Next day"
          onClick={() => setDate(shiftDate(date, 1))}
        >
          <ChevronRight className="size-4" />
        </button>
        <Button variant="ghost" className="hidden rounded-full sm:inline-flex" onClick={() => setDate(todayIso())}>
          Today
        </Button>
      </header>
      {calOpen ? (
        <DayCalendar
          personId={personId}
          value={date}
          onChange={(iso) => {
            setDate(iso);
            setCalOpen(false);
          }}
        />
      ) : null}
      {viewingOther ? (
        <p className="text-sm text-muted">
          {person?.name}
          {` · editing as ${people.find((p) => p.id === meId)?.role === "owner" ? "CEO" : "Admin"}`}
        </p>
      ) : null}
      <Button variant="secondary" className="sm:hidden" onClick={() => setDate(todayIso())}>
        Today
      </Button>
      {viewingOther && person && person.role !== "owner" ? (
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Access</span>
          <select
            value={person.role === "admin" ? "admin" : "employee"}
            aria-label={`Access for ${person.name}`}
            className="h-10 min-w-[8.5rem] rounded-full bg-surface-2 px-3 pr-8 text-sm"
            onChange={(e) =>
              promoteAdmin(personId, e.target.value === "admin" ? "admin" : "employee")
            }
          >
            <option value="employee">Employee</option>
            <option value="admin">Admin</option>
          </select>
        </label>
      ) : viewingOther && person?.role === "owner" ? (
        <p className="text-sm text-muted">Owner access is locked.</p>
      ) : null}

      {totals.sleepMissing ? (
        <p className="rounded-2xl bg-[#2c2618] px-5 py-3.5 text-sm text-[#e4c98a]">
          Sleep not set yet — awake is counted from wake until now. Add Day Ended when you actually
          go to bed.
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <BoundCard
          label="Wake · Day started"
          value={wake}
          onChange={(v) => setBound(personId, date, { wake: v || null })}
          onNow={() => setBound(personId, date, { wake: nowHm() })}
          onClear={() => setBound(personId, date, { wake: null })}
        />
        <BoundCard
          label="Sleep · Day ended"
          value={sleep}
          onChange={(v) => setBound(personId, date, { sleep: v || null })}
          onNow={() => setBound(personId, date, { sleep: nowHm() })}
          onClear={() => setBound(personId, date, { sleep: null })}
        />
      </div>
      {bound?.editedBy ? (
        <p className="text-xs text-muted">Wake / sleep last edited by {bound.editedBy}</p>
      ) : null}

      <section className="rounded-[28px] bg-surface p-4 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]">
        <h2 className="text-sm font-medium">Day type</h2>
        <p className="mt-1 text-xs text-muted">
          Off and Vacation keep hours at 0. Half day is a label — logged time still counts.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DAY_STATUS_OPTIONS.map((opt) => {
            const on = dayStatus === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBound(personId, date, { dayStatus: opt.id })}
                className={cn(
                  "min-h-11 rounded-full px-3 text-sm",
                  on ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        {dayStatus === "off" || dayStatus === "vacation" ? (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="flex-1 text-xs text-muted">
              From
              <input
                type="date"
                value={date}
                readOnly
                className="mt-1 h-11 w-full rounded-full bg-surface-2 px-3 text-sm text-fg"
              />
            </label>
            <label className="flex-1 text-xs text-muted">
              To
              <input
                type="date"
                value={rangeEnd}
                onChange={(e) => setRangeEnd(e.target.value)}
                className="mt-1 h-11 w-full rounded-full bg-surface-2 px-3 text-sm text-fg"
              />
            </label>
            <button
              type="button"
              className="h-11 rounded-full bg-surface-2 px-4 text-sm"
              onClick={() => setAwayRange(personId, date, rangeEnd || date, dayStatus)}
            >
              Apply to range
            </button>
          </div>
        ) : null}
        {dayStatus === "off" ? (
          <p className="mt-3 text-sm text-away-off">Off — this date is 0 hours. Wake is not required.</p>
        ) : null}
        {dayStatus === "vacation" ? (
          <p className="mt-3 text-sm text-away-vac">Vacation — these dates stay 0 hours.</p>
        ) : null}
        {dayStatus === "half" ? (
          <p className="mt-3 text-sm text-away-half">
            Half day — log Wake and real tasks. Hours are whatever you worked.
          </p>
        ) : null}
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <LedgerStat label="Productive" value={formatHm(totals.productiveMin)} tone="work" />
        <LedgerStat label="Personal" value={formatHm(totals.personalMin)} tone="personal" />
        <LedgerStat label="Time travelled" value={formatHm(totals.travelMin)} tone="travel" />
        <LedgerStat label="Delivery" value={formatHm(totals.deliveryMin)} tone="delivery" />
        <LedgerStat label="Buffer" value={formatHm(totals.bufferMin)} tone="buffer" />
        <LedgerStat label="Awake" value={formatHm(totals.awakeMin)} />
      </div>
      <p className="text-xs leading-relaxed text-muted">
        {totals.travelMin > 0 || totals.deliveryMin > 0
          ? "Time travelled and Delivery stay the full block. Work or personal during them still counts in those totals, so do not add the cards together."
          : `Balance ${formatHm(totals.awakeMin)} = productive + personal + buffer${
              totals.awakeMin === totals.productiveMin + totals.personalMin + totals.bufferMin
                ? " · matches awake exactly"
                : ""
            }.`}
      </p>

      <section className="rounded-[28px] bg-surface p-5 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]">
        <h2 className="text-sm font-medium">Day map</h2>
        <LoggedGantt
          tasks={listed}
          categories={categories}
          statuses={statuses}
          wake={wake}
          sleep={sleep}
          nowMin={nowMin}
          isToday={isToday}
        />
      </section>

      <section className="rounded-[28px] bg-surface p-4 shadow-[0_0_0_1px_rgba(236,234,228,0.08)] sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium">Tasks</h2>
          <Button onClick={startNewTask} className="rounded-full">
            <Plus className="size-4" />
            Log task
          </Button>
        </div>
        {listed.length === 0 ? (
          <p className="py-8 text-sm text-muted">Nothing logged this day.</p>
        ) : (
          <ul>
            {listed.map((task) => {
              const cat = catMap[task.categoryId];
              const st = stMap[task.statusId];
              const tone = taskTone(task, cat);
              const span = spanForTask(task.start, task.end, { nowMin, isToday });
              return (
                <li
                  key={task.id}
                  className="flex flex-col gap-2 border-t border-border py-3 first:border-t-0 sm:flex-row sm:items-center"
                >
                  <button
                    type="button"
                    className="min-h-11 min-w-0 flex-1 text-left"
                    onClick={() => setEditing(task)}
                  >
                    <span className="block text-xs tabular-nums text-muted">
                      {formatClock(task.start)}
                      {task.end ? ` – ${formatClock(task.end)}` : " – now"}
                    </span>
                    <span className="mt-0.5 block line-clamp-2 font-medium">{task.name || "Untitled"}</span>
                    {task.notes ? (
                      <span className="mt-0.5 block text-sm text-muted">{task.notes}</span>
                    ) : null}
                    {task.editedBy ? (
                      <span className="mt-1 block text-xs text-faint">
                        Edited by {task.editedBy}
                      </span>
                    ) : null}
                  </button>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <Chip
                      className={cn(
                        tone === "work" && "bg-work/20 text-work",
                        tone === "personal" && "bg-personal/20 text-personal",
                        tone === "travel" && "bg-travel/20 text-travel",
                        tone === "delivery" && "bg-delivery/20 text-delivery",
                      )}
                    >
                      {cat?.name}
                    </Chip>
                    {span ? (
                      <Chip className="tabular-nums">{formatHm(span.end - span.start)}</Chip>
                    ) : null}
                    <Chip className={statusChipClass(st?.name)}>{st?.name}</Chip>
                    {st?.name === "In Progress" ? (
                      <Button
                        variant="secondary"
                        className="h-7 min-h-0 rounded-full px-2.5 text-xs"
                        onClick={() => holdTask(task.id)}
                      >
                        <Pause className="size-3" />
                        Hold
                      </Button>
                    ) : null}
                    {st?.name === "On Hold" ? (
                      <Button className="h-7 min-h-0 rounded-full px-2.5 text-xs" onClick={() => resumeTask(task.id)}>
                        <Play className="size-3" />
                        Resume
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {editing ? (
        <TaskSheet
          task={editing}
          categories={taskCategories}
          statuses={statuses}
          onSave={(task) => {
            upsertTask(task);
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}

function BoundCard({
  label,
  value,
  onChange,
  onNow,
  onClear,
}: {
  label: string;
  value: string | null;
  onChange: (v: string) => void;
  onNow: () => void;
  onClear: () => void;
}) {
  return (
    <div className="rounded-[22px] bg-surface p-4 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]">
      <p className="text-xs text-muted">{label}</p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="time"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 w-full rounded-xl bg-bg px-3 text-base tabular-nums text-fg sm:min-w-0 sm:flex-1"
        />
        <div className="grid grid-cols-2 gap-3 sm:flex sm:w-auto">
          <button type="button" className="h-12 rounded-xl bg-surface-2 px-4 text-sm" onClick={onNow}>
            Now
          </button>
          <button type="button" className="h-12 rounded-xl bg-surface-2 px-4 text-sm text-muted" onClick={onClear}>
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskSheet({
  task,
  categories,
  statuses,
  onSave,
  onClose,
}: {
  task: Task;
  categories: ReturnType<typeof useDesignStore.getState>["categories"];
  statuses: ReturnType<typeof useDesignStore.getState>["statuses"];
  onSave: (task: Task) => void;
  onClose: () => void;
}) {
  const deleteTask = useDesignStore((s) => s.deleteTask);
  const addCategory = useDesignStore((s) => s.addCategory);
  const renameCategory = useDesignStore((s) => s.renameCategory);
  const deleteCategory = useDesignStore((s) => s.deleteCategory);
  const addStatus = useDesignStore((s) => s.addStatus);
  const renameStatus = useDesignStore((s) => s.renameStatus);
  const deleteStatus = useDesignStore((s) => s.deleteStatus);
  const [draft, setDraft] = useState<Task>(task);
  const isNew = task.id.startsWith("t-new-");

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-bg/70 p-3 pt-10 sm:items-center sm:pt-3">
      <form
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-surface p-4 shadow-[0_0_0_1px_rgba(236,234,228,0.12)] sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            ...draft,
            name: draft.name.trim() || "Untitled",
            start: draft.start,
            end: draft.end ? draft.end : null,
          });
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl">{isNew ? "New task" : "Edit task"}</h3>
          <button type="button" className="grid size-11 place-items-center text-sm" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="flex flex-col gap-5">
          <label className="text-xs font-medium tracking-wide text-muted">
            Name
            <input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="What are you doing?"
              className="mt-1.5 h-11 w-full rounded-lg bg-surface-2 px-3 text-base text-fg"
            />
          </label>
          <MenuOpenScope>
            <CategoryMenu
              value={draft.categoryId}
              items={categories}
              onChange={(id) => {
                const cat = categories.find((c) => c.id === id);
                setDraft({
                  ...draft,
                  categoryId: id,
                  kind: cat?.kind === "personal" || cat?.kind === "break" || cat?.kind === "travel" || cat?.kind === "delivery" ? cat.kind : "work",
                });
              }}
              onAdd={addCategory}
              onRename={renameCategory}
              onDelete={deleteCategory}
            />
            {(() => {
              const shown: CategoryKind =
                draft.kind === "personal" ||
                draft.kind === "break" ||
                draft.kind === "work" ||
                draft.kind === "travel" ||
                draft.kind === "delivery"
                  ? draft.kind
                  : ["personal", "break", "travel", "delivery"].includes(
                      categories.find((c) => c.id === draft.categoryId)?.kind ?? "",
                    )
                    ? (categories.find((c) => c.id === draft.categoryId)?.kind as CategoryKind)
                    : "work";
              return (
                <div>
                  <p className="mb-1.5 text-[11px] text-muted">
                    Type for this task · <span className="capitalize text-fg">{shown}</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    {(["work", "personal", "break", "travel", "delivery"] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setDraft({ ...draft, kind: k })}
                        className={cn(
                          "h-11 rounded-lg text-sm capitalize",
                          shown === k ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted",
                        )}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
            <StatusMenu
              value={draft.statusId}
              items={statuses}
              onChange={(id) => setDraft({ ...draft, statusId: id })}
              onAdd={addStatus}
              onRename={renameStatus}
              onDelete={deleteStatus}
            />
          </MenuOpenScope>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TimeField
              label="Start"
              value={draft.start ?? ""}
              onChange={(v) => setDraft({ ...draft, start: v || null })}
            />
            <TimeField
              label="End"
              value={draft.end ?? ""}
              onChange={(v) => setDraft({ ...draft, end: v || null })}
              onNow={() => {
                const done = statuses.find((s) => s.name === "Completed");
                setDraft({
                  ...draft,
                  end: nowHm(),
                  statusId: done?.id ?? draft.statusId,
                });
              }}
              allowEmpty
            />
          </div>
          <label className="text-xs font-medium tracking-wide text-muted">
            Notes
            <textarea
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              rows={3}
              className="mt-1.5 w-full rounded-lg bg-surface-2 p-3 text-base text-fg"
            />
          </label>
          <Button type="submit">{isNew ? "Add task" : "Save"}</Button>
          {!isNew ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                deleteTask(task.id);
                onClose();
              }}
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          ) : null}
        </div>
      </form>
    </div>
  );
}

function TimeField({
  label,
  value,
  onChange,
  onNow,
  allowEmpty,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onNow?: () => void;
  allowEmpty?: boolean;
}) {
  return (
    <label className="text-xs font-medium tracking-wide text-muted">
      {label}
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 h-12 w-full rounded-lg bg-surface-2 px-3 text-base text-fg"
      />
      <span className="mt-2 grid grid-cols-2 gap-3">
        <button
          type="button"
          className="h-12 rounded-lg bg-surface-2 text-sm"
          onClick={() => (onNow ? onNow() : onChange(nowHm()))}
        >
          Now
        </button>
        <button
          type="button"
          className="h-12 rounded-lg bg-surface-2 text-sm"
          onClick={() => allowEmpty && onChange("")}
          disabled={!allowEmpty}
        >
          Clear
        </button>
      </span>
    </label>
  );
}
