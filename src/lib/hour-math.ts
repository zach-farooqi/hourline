/** Minutes from local midnight. End < start means overnight (end + 1440). */

export type DayTask = {
  categoryKind: "work" | "personal" | "break" | "travel" | "delivery" | "wake" | "sleep";
  status: string;
  start: string | null;
  end: string | null;
};

export type DayBounds = {
  wake: string | null;
  sleep: string | null;
};

export type DayTotals = {
  awakeMin: number;
  productiveMin: number;
  personalMin: number;
  bufferMin: number;
  /** Full travel blocks. Does not shrink when work or personal sits inside. */
  travelMin: number;
  /** Travel inside the awake window with no work or personal on top. Bar fill only. */
  travelFillMin: number;
  /** Full local delivery blocks. Does not shrink when work or personal sits inside. */
  deliveryMin: number;
  /** Delivery inside the awake window not already counted as work, personal, or travel. Bar fill only. */
  deliveryFillMin: number;
  sleepMissing: boolean;
};

type Interval = { start: number; end: number };

export function parseHm(value: string): number {
  const [hRaw, mRaw] = value.split(":");
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function closedEnd(startMin: number, endMin: number): number {
  if (endMin < startMin) return endMin + 24 * 60;
  return endMin;
}

function mergeUnion(ranges: Interval[]): Interval[] {
  if (ranges.length === 0) return [];
  const sorted = [...ranges].sort((a, b) => a.start - b.start || a.end - b.end);
  const out: Interval[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i];
    const last = out[out.length - 1];
    if (cur.start <= last.end) last.end = Math.max(last.end, cur.end);
    else out.push({ ...cur });
  }
  return out;
}

function lengthOf(ranges: Interval[]): number {
  return ranges.reduce((sum, r) => sum + Math.max(0, r.end - r.start), 0);
}

function overlapLen(a: Interval[], b: Interval[]): number {
  const left = mergeUnion(a);
  const right = mergeUnion(b);
  let i = 0;
  let j = 0;
  let sum = 0;
  while (i < left.length && j < right.length) {
    const start = Math.max(left[i].start, right[j].start);
    const end = Math.min(left[i].end, right[j].end);
    if (end > start) sum += end - start;
    if (left[i].end <= right[j].end) i += 1;
    else j += 1;
  }
  return sum;
}

function clipTo(ranges: Interval[], window: Interval): Interval[] {
  const clipped: Interval[] = [];
  for (const r of mergeUnion(ranges)) {
    const start = Math.max(r.start, window.start);
    const end = Math.min(r.end, window.end);
    if (end > start) clipped.push({ start, end });
  }
  return clipped;
}

function subtractCuts(base: Interval[], cuts: Interval[]): Interval[] {
  let result = mergeUnion(base);
  for (const cut of mergeUnion(cuts)) {
    const next: Interval[] = [];
    for (const r of result) {
      if (cut.end <= r.start || cut.start >= r.end) {
        next.push(r);
        continue;
      }
      if (r.start < cut.start) next.push({ start: r.start, end: cut.start });
      if (cut.end < r.end) next.push({ start: cut.end, end: r.end });
    }
    result = next.filter((x) => x.end > x.start);
  }
  return result;
}

function toInterval(
  start: string | null,
  end: string | null,
  nowMin: number,
  isToday: boolean,
): Interval | null {
  if (!start) return null;
  const startMin = parseHm(start);
  if (end) {
    return { start: startMin, end: closedEnd(startMin, parseHm(end)) };
  }
  if (!isToday) return null;
  if (nowMin >= startMin) return { start: startMin, end: nowMin };
  return { start: startMin, end: nowMin + 1440 };
}

function collectKinds(tasks: DayTask[], opts: { nowMin: number; isToday: boolean }) {
  const work: Interval[] = [];
  const personal: Interval[] = [];
  const travel: Interval[] = [];
  const delivery: Interval[] = [];
  for (const task of tasks) {
    if (task.categoryKind === "wake" || task.categoryKind === "sleep") continue;
    const interval = toInterval(task.start, task.end, opts.nowMin, opts.isToday);
    if (!interval) continue;
    if (task.categoryKind === "work") work.push(interval);
    else if (task.categoryKind === "travel") travel.push(interval);
    else if (task.categoryKind === "delivery") delivery.push(interval);
    else personal.push(interval);
  }
  const workUnion = mergeUnion(work);
  const personalUnion = mergeUnion(personal);
  const travelUnion = mergeUnion(travel);
  const deliveryUnion = mergeUnion(delivery);
  const productive = subtractCuts(workUnion, personalUnion);
  return { work, personal, travel, delivery, workUnion, personalUnion, travelUnion, deliveryUnion, productive };
}

export function cancelledWorkMinutes(
  tasks: DayTask[],
  opts: { nowMin: number; isToday: boolean },
): number {
  const ranges: Interval[] = [];
  for (const task of tasks) {
    if (task.status !== "Cancelled") continue;
    if (task.categoryKind !== "work") continue;
    const interval = toInterval(task.start, task.end, opts.nowMin, opts.isToday);
    if (interval) ranges.push(interval);
  }
  return lengthOf(mergeUnion(ranges));
}

export function pendingWorkMinutes(
  tasks: DayTask[],
  opts: { nowMin: number; isToday: boolean },
): number {
  const ranges: Interval[] = [];
  for (const task of tasks) {
    if (task.status !== "Pending") continue;
    if (task.categoryKind !== "work") continue;
    const interval = toInterval(task.start, task.end, opts.nowMin, opts.isToday);
    if (interval) ranges.push(interval);
  }
  return lengthOf(mergeUnion(ranges));
}

function awakeWindow(
  bounds: DayBounds,
  intervals: Interval[],
  opts: { nowMin: number; isToday: boolean },
): { start: number; end: number } | null {
  const awakeStart = bounds.wake ? parseHm(bounds.wake) : 0;
  let awakeEnd: number | null = null;
  if (bounds.sleep) {
    awakeEnd = closedEnd(awakeStart, parseHm(bounds.sleep));
  } else if (opts.isToday) {
    const lastTaskEnd = intervals.reduce((max, r) => Math.max(max, r.end), 0);
    awakeEnd = Math.max(opts.nowMin, lastTaskEnd);
  } else {
    const lastTaskEnd = intervals.reduce((max, r) => Math.max(max, r.end), 0);
    awakeEnd = lastTaskEnd > awakeStart ? lastTaskEnd : awakeStart;
  }
  if (!bounds.wake || awakeEnd === null) return null;
  return { start: awakeStart, end: Math.max(awakeStart, awakeEnd) };
}

export function computeDayTotals(
  tasks: DayTask[],
  bounds: DayBounds,
  opts: { nowMin: number; isToday: boolean },
): DayTotals {
  const { work, personal, travel, delivery, personalUnion, travelUnion, deliveryUnion, productive } = collectKinds(tasks, opts);
  const productiveMin = lengthOf(productive);
  const personalMin = lengthOf(personalUnion);
  const travelMin = lengthOf(travelUnion);
  const deliveryMin = lengthOf(deliveryUnion);
  const window = awakeWindow(bounds, [...work, ...personal, ...travel, ...delivery], opts);
  const awakeMin = window ? Math.max(0, window.end - window.start) : 0;
  let travelFillMin = 0;
  let deliveryFillMin = 0;
  if (window) {
    const busy = clipTo([...productive, ...personalUnion], window);
    const travelIn = clipTo(travelUnion, window);
    travelFillMin = Math.max(0, lengthOf(travelIn) - overlapLen(travelIn, busy));
    const claimed = clipTo([...busy, ...travelIn], window);
    const deliveryIn = clipTo(deliveryUnion, window);
    deliveryFillMin = Math.max(0, lengthOf(deliveryIn) - overlapLen(deliveryIn, claimed));
  }
  const bufferMin = Math.max(0, awakeMin - productiveMin - personalMin - travelFillMin - deliveryFillMin);
  return {
    awakeMin,
    productiveMin,
    personalMin,
    bufferMin,
    travelMin,
    travelFillMin,
    deliveryMin,
    deliveryFillMin,
    sleepMissing: Boolean(bounds.wake) && !bounds.sleep,
  };
}

export function allocatedPercents(totals: DayTotals): {
  work: number;
  personal: number;
  buffer: number;
} {
  const { awakeMin } = totals;
  if (awakeMin <= 0) return { work: 0, personal: 0, buffer: 0 };
  return {
    work: (totals.productiveMin / awakeMin) * 100,
    personal: (totals.personalMin / awakeMin) * 100,
    buffer: (totals.bufferMin / awakeMin) * 100,
  };
}

export type ToneSegment = {
  start: number;
  end: number;
  tone: "work" | "personal" | "buffer" | "travel" | "delivery";
};

export function allocatedTimeline(
  tasks: DayTask[],
  bounds: DayBounds,
  opts: { nowMin: number; isToday: boolean },
): ToneSegment[] {
  const { work, personal, travel, delivery, personalUnion, travelUnion, deliveryUnion, productive } = collectKinds(tasks, opts);
  const window = awakeWindow(bounds, [...work, ...personal, ...travel, ...delivery], opts);
  if (!window || window.end <= window.start) return [];
  const points = new Set<number>([window.start, window.end]);
  for (const r of [...productive, ...personalUnion, ...travelUnion, ...deliveryUnion]) {
    points.add(r.start);
    points.add(r.end);
  }
  const sorted = [...points]
    .filter((p) => p >= window.start && p <= window.end)
    .sort((a, b) => a - b);
  const inside = (ranges: Interval[], t: number) =>
    ranges.some((r) => t >= r.start && t < r.end);
  const segs: ToneSegment[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i];
    const end = sorted[i + 1];
    if (end <= start) continue;
    const mid = (start + end) / 2;
    const tone: ToneSegment["tone"] = inside(personalUnion, mid)
      ? "personal"
      : inside(productive, mid)
        ? "work"
        : inside(travelUnion, mid)
          ? "travel"
          : inside(deliveryUnion, mid)
            ? "delivery"
            : "buffer";
    const last = segs[segs.length - 1];
    if (last && last.tone === tone) last.end = end;
    else segs.push({ start, end, tone });
  }
  return segs;
}

export function spanForTask(
  start: string | null,
  end: string | null,
  opts: { nowMin: number; isToday: boolean },
): { start: number; end: number } | null {
  return toInterval(start, end, opts.nowMin, opts.isToday);
}

export function awakeSpan(
  tasks: DayTask[],
  bounds: DayBounds,
  opts: { nowMin: number; isToday: boolean },
): { start: number; end: number } | null {
  const { work, personal, travel, delivery } = collectKinds(tasks, opts);
  return awakeWindow(bounds, [...work, ...personal, ...travel, ...delivery], opts);
}

export function withDayStatus(totals: DayTotals, status?: string | null): DayTotals {
  if (status === "off" || status === "vacation") {
    return {
      awakeMin: 0,
      productiveMin: 0,
      personalMin: 0,
      bufferMin: 0,
      travelMin: 0,
      travelFillMin: 0,
      deliveryMin: 0,
      deliveryFillMin: 0,
      sleepMissing: false,
    };
  }
  return totals;
}
