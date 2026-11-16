import { computeDayTotals, parseHm, withDayStatus, type DayTotals } from "@/lib/hour-math";
import type { Category, Person, Task } from "@/lib/mock";
import type { DayBound } from "@/lib/design-store";
import { formatHm, monthDays, nowHm, todayIso } from "@/lib/utils";

function engineTasks(tasks: Task[], categories: Category[]) {
  return tasks.map((task) => ({
    categoryKind: task.kind ?? categories.find((c) => c.id === task.categoryId)?.kind ?? "work",
    status: "",
    start: task.start,
    end: task.end,
  }));
}

function empty(): DayTotals {
  return { awakeMin: 0, productiveMin: 0, personalMin: 0, bufferMin: 0, travelMin: 0, travelFillMin: 0, deliveryMin: 0, deliveryFillMin: 0, sleepMissing: false };
}

function add(a: DayTotals, b: DayTotals): DayTotals {
  return {
    awakeMin: a.awakeMin + b.awakeMin,
    productiveMin: a.productiveMin + b.productiveMin,
    personalMin: a.personalMin + b.personalMin,
    bufferMin: a.bufferMin + b.bufferMin,
    travelMin: a.travelMin + b.travelMin,
    travelFillMin: a.travelFillMin + b.travelFillMin,
    deliveryMin: a.deliveryMin + b.deliveryMin,
    deliveryFillMin: a.deliveryFillMin + b.deliveryFillMin,
    sleepMissing: a.sleepMissing || b.sleepMissing,
  };
}

function totalsOn(
  tasks: Task[],
  bounds: DayBound[],
  categories: Category[],
  personId: string,
  iso: string,
): DayTotals {
  const dayTasks = tasks.filter((t) => t.personId === personId && t.date === iso);
  const bound = bounds.find((b) => b.personId === personId && b.date === iso);
  return withDayStatus(
    computeDayTotals(
      engineTasks(dayTasks, categories),
      { wake: bound?.wake ?? null, sleep: bound?.sleep ?? null },
      { nowMin: parseHm(nowHm()), isToday: iso === todayIso() },
    ),
    bound?.dayStatus,
  );
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

function toCsv(rows: string[][]): string {
  return rows.map((r) => r.map(csvEscape).join(",")).join("\n");
}

export function downloadFile(filename: string, mime: string, body: string) {
  const blob = new Blob([body], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function printHtml(title: string, inner: string) {
  const html = `<!doctype html>
<html><head><meta charset="utf-8"/><title>${title}</title>
<style>
  body { font-family: Newsreader, Georgia, serif; background: #111; color: #eceae4; padding: 32px; }
  h1 { font-weight: 500; margin: 0 0 8px; }
  p, td, th { font-family: Inter, system-ui, sans-serif; }
  .muted { color: #9c9890; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid #333; font-size: 13px; }
  .work { color: #6aa89e; }
  .personal { color: #c4a06c; }
  .cards { display: flex; gap: 12px; flex-wrap: wrap; margin: 20px 0; }
  .card { border: 1px solid #333; border-radius: 16px; padding: 12px 16px; min-width: 140px; }
  .num { font-size: 22px; margin-top: 4px; }
</style></head><body>${inner}</body></html>`;
  const w = window.open("", "_blank");
  if (!w) {
    downloadFile(`${title.replaceAll(" ", "-").toLowerCase()}.html`, "text/html;charset=utf-8", html);
    return;
  }
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 250);
}

function monthMeta(date: string) {
  const [y, m] = date.split("-").map(Number);
  const year = y || 2026;
  const month = m || 8;
  const days = monthDays(year, month);
  const label = new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  return { year, month, days, label };
}

export function exportPersonMonth(opts: {
  person: Person;
  date: string;
  tasks: Task[];
  bounds: DayBound[];
  categories: Category[];
  kind: "csv" | "pdf";
}) {
  const { days, label } = monthMeta(opts.date);
  const rows: DayTotals[] = days.map((iso) =>
    totalsOn(opts.tasks, opts.bounds, opts.categories, opts.person.id, iso),
  );
  const month = rows.reduce(add, empty());
  if (opts.kind === "csv") {
    const csv = toCsv([
      ["Date", "Status", "Productive", "Personal", "Time travelled", "Delivery", "Buffer", "Awake"],
      ...days.map((iso, i) => [
        iso,
        opts.bounds.find((b) => b.personId === opts.person.id && b.date === iso)?.dayStatus || "working",
        formatHm(rows[i].productiveMin),
        formatHm(rows[i].personalMin),
        formatHm(rows[i].travelMin),
        formatHm(rows[i].deliveryMin),
        formatHm(rows[i].bufferMin),
        formatHm(rows[i].awakeMin),
      ]),
      [
        "Month total",
        formatHm(month.productiveMin),
        formatHm(month.personalMin),
        formatHm(month.travelMin),
        formatHm(month.deliveryMin),
        formatHm(month.bufferMin),
        formatHm(month.awakeMin),
      ],
    ]);
    downloadFile(
      `hourline-${opts.person.name.replaceAll(" ", "-").toLowerCase()}-${label.replaceAll(" ", "-").toLowerCase()}.csv`,
      "text/csv;charset=utf-8",
      csv,
    );
    return;
  }
  printHtml(
    `Hourline · ${opts.person.name} · ${label}`,
    `<p class="muted">Hourline</p>
     <h1>${opts.person.name}</h1>
     <p class="muted">${label} monthly ledger</p>
     <div class="cards">
       <div class="card"><div class="muted">Productive</div><div class="num work">${formatHm(month.productiveMin)}</div></div>
       <div class="card"><div class="muted">Personal</div><div class="num personal">${formatHm(month.personalMin)}</div></div>
       <div class="card"><div class="muted">Time travelled</div><div class="num">${formatHm(month.travelMin)}</div></div>
       <div class="card"><div class="muted">Delivery</div><div class="num">${formatHm(month.deliveryMin)}</div></div>
       <div class="card"><div class="muted">Buffer</div><div class="num">${formatHm(month.bufferMin)}</div></div>
       <div class="card"><div class="muted">Awake</div><div class="num">${formatHm(month.awakeMin)}</div></div>
     </div>
     <table><thead><tr><th>Date</th><th>Productive</th><th>Personal</th><th>Buffer</th><th>Awake</th></tr></thead>
     <tbody>${days
       .map(
         (iso, i) =>
           `<tr><td>${iso}</td><td class="work">${formatHm(rows[i].productiveMin)}</td><td class="personal">${formatHm(rows[i].personalMin)}</td><td>${formatHm(rows[i].bufferMin)}</td><td>${formatHm(rows[i].awakeMin)}</td></tr>`,
       )
       .join("")}</tbody></table>
     <p class="muted">Generated from this page. Not stored on a server.</p>`,
  );
}

export function exportPersonDay(opts: {
  person: Person;
  date: string;
  tasks: Task[];
  bounds: DayBound[];
  categories: Category[];
  kind: "csv" | "pdf";
}) {
  const dayTasks = opts.tasks.filter((t) => t.personId === opts.person.id && t.date === opts.date);
  const tot = totalsOn(opts.tasks, opts.bounds, opts.categories, opts.person.id, opts.date);
  const bound = opts.bounds.find((b) => b.personId === opts.person.id && b.date === opts.date);
  if (opts.kind === "csv") {
    const csv = toCsv([
      ["Name", "Category", "Start", "End", "Notes"],
      ...dayTasks.map((t) => [
        t.name,
        opts.categories.find((c) => c.id === t.categoryId)?.name ?? "",
        t.start ?? "",
        t.end ?? "",
        t.notes,
      ]),
      [],
      ["Wake", bound?.wake ?? ""],
      ["Sleep", bound?.sleep ?? ""],
      ["Productive", formatHm(tot.productiveMin)],
      ["Personal", formatHm(tot.personalMin)],
      ["Time travelled", formatHm(tot.travelMin)],
      ["Delivery", formatHm(tot.deliveryMin)],
      ["Buffer", formatHm(tot.bufferMin)],
      ["Awake", formatHm(tot.awakeMin)],
    ]);
    downloadFile(`hourline-${opts.date}-${opts.person.name.replaceAll(" ", "-").toLowerCase()}.csv`, "text/csv;charset=utf-8", csv);
    return;
  }
  printHtml(
    `Hourline · ${opts.person.name} · ${opts.date}`,
    `<p class="muted">Hourline daily tracker</p>
     <h1>${opts.person.name}</h1>
     <p class="muted">${opts.date} · wake ${bound?.wake ?? "—"} · sleep ${bound?.sleep ?? "—"}</p>
     <div class="cards">
       <div class="card"><div class="muted">Productive</div><div class="num work">${formatHm(tot.productiveMin)}</div></div>
       <div class="card"><div class="muted">Personal</div><div class="num personal">${formatHm(tot.personalMin)}</div></div>
       <div class="card"><div class="muted">Time travelled</div><div class="num">${formatHm(tot.travelMin)}</div></div>
       <div class="card"><div class="muted">Delivery</div><div class="num">${formatHm(tot.deliveryMin)}</div></div>
       <div class="card"><div class="muted">Buffer</div><div class="num">${formatHm(tot.bufferMin)}</div></div>
       <div class="card"><div class="muted">Awake</div><div class="num">${formatHm(tot.awakeMin)}</div></div>
     </div>
     <table><thead><tr><th>Time</th><th>Task</th><th>Category</th></tr></thead>
     <tbody>${dayTasks
       .map((t) => {
         const cat = opts.categories.find((c) => c.id === t.categoryId)?.name ?? "";
         return `<tr><td>${t.start ?? "—"}–${t.end ?? "now"}</td><td>${t.name}</td><td>${cat}</td></tr>`;
       })
       .join("")}</tbody></table>`,
  );
}

export function exportTeamMonth(opts: {
  date: string;
  people: Person[];
  tasks: Task[];
  bounds: DayBound[];
  categories: Category[];
  kind: "csv" | "pdf";
}) {
  const logging = opts.people.filter((p) => p.joined && p.countInTeam !== false);
  const { days, label } = monthMeta(opts.date);
  const perDay = days.map((iso) =>
    logging.reduce(
      (acc, p) => add(acc, totalsOn(opts.tasks, opts.bounds, opts.categories, p.id, iso)),
      empty(),
    ),
  );
  const month = perDay.reduce(add, empty());
  const selected = logging.map((p) => ({
    person: p,
    tot: totalsOn(opts.tasks, opts.bounds, opts.categories, p.id, opts.date),
  }));
  if (opts.kind === "csv") {
    const csv = toCsv([
      ["Company month", label],
      ["Date", "Productive", "Personal", "Time travelled", "Delivery", "Buffer", "Awake"],
      ...days.map((iso, i) => [
        iso,
        formatHm(perDay[i].productiveMin),
        formatHm(perDay[i].personalMin),
        formatHm(perDay[i].travelMin),
        formatHm(perDay[i].deliveryMin),
        formatHm(perDay[i].bufferMin),
        formatHm(perDay[i].awakeMin),
      ]),
      [],
      [`People on ${opts.date}`, "Department", "Productive", "Personal", "Time travelled", "Delivery", "Buffer", "Awake"],
      ...selected.map((r) => [
        r.person.name,
        r.person.department,
        formatHm(r.tot.productiveMin),
        formatHm(r.tot.personalMin),
        formatHm(r.tot.travelMin),
        formatHm(r.tot.deliveryMin),
        formatHm(r.tot.bufferMin),
        formatHm(r.tot.awakeMin),
      ]),
    ]);
    downloadFile(`hourline-team-${label.replaceAll(" ", "-").toLowerCase()}.csv`, "text/csv;charset=utf-8", csv);
    return;
  }
  printHtml(
    `Hourline · Team · ${label}`,
    `<p class="muted">Hourline team ledger</p>
     <h1>Arcadia</h1>
     <p class="muted">${label} · ${logging.length} people</p>
     <div class="cards">
       <div class="card"><div class="muted">Productive</div><div class="num work">${formatHm(month.productiveMin)}</div></div>
       <div class="card"><div class="muted">Personal</div><div class="num personal">${formatHm(month.personalMin)}</div></div>
       <div class="card"><div class="muted">Time travelled</div><div class="num">${formatHm(month.travelMin)}</div></div>
       <div class="card"><div class="muted">Delivery</div><div class="num">${formatHm(month.deliveryMin)}</div></div>
       <div class="card"><div class="muted">Buffer</div><div class="num">${formatHm(month.bufferMin)}</div></div>
       <div class="card"><div class="muted">Awake</div><div class="num">${formatHm(month.awakeMin)}</div></div>
     </div>
     <h2>Selected day ${opts.date}</h2>
     <table><thead><tr><th>Person</th><th>Department</th><th>Productive</th><th>Personal</th><th>Buffer</th></tr></thead>
     <tbody>${selected
       .map(
         (r) =>
           `<tr><td>${r.person.name}</td><td>${r.person.department}</td><td class="work">${formatHm(r.tot.productiveMin)}</td><td class="personal">${formatHm(r.tot.personalMin)}</td><td>${formatHm(r.tot.bufferMin)}</td></tr>`,
       )
       .join("")}</tbody></table>`,
  );
}
