import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeDayTotals, parseHm, withDayStatus, type DayTask } from "./hour-math.ts";

const specTasks: DayTask[] = [
  { categoryKind: "work", status: "Completed", start: "10:00", end: "14:00" },
  { categoryKind: "work", status: "Completed", start: "12:30", end: "13:00" },
  { categoryKind: "work", status: "Completed", start: "13:00", end: "15:00" },
  { categoryKind: "personal", status: "Completed", start: "13:00", end: "13:30" },
  { categoryKind: "work", status: "Completed", start: "15:30", end: "16:00" },
];

describe("hour math", () => {
  it("unions overlapping work and cuts nested personal; buffer is the gap", () => {
    const totals = computeDayTotals(
      specTasks,
      { wake: "08:00", sleep: "22:00" },
      { nowMin: parseHm("22:00"), isToday: false },
    );
    // Union of work = 10:00–15:00 + 15:30–16:00 = 5.5h, minus lunch 0.5h = 5h
    assert.equal(totals.productiveMin, 5 * 60);
    assert.equal(totals.personalMin, 30);
    assert.equal(totals.awakeMin, 14 * 60);
    assert.equal(totals.bufferMin, 14 * 60 - 5 * 60 - 30);
  });

  it("does not sum overlapping work", () => {
    const totals = computeDayTotals(
      [
        { categoryKind: "work", status: "Completed", start: "10:00", end: "14:00" },
        { categoryKind: "work", status: "Completed", start: "12:00", end: "15:00" },
      ],
      { wake: "08:00", sleep: "18:00" },
      { nowMin: parseHm("18:00"), isToday: false },
    );
    assert.equal(totals.productiveMin, 5 * 60);
  });

  it("counts cancelled hours; cancelled fully inside another work block adds 0 extra", () => {
    const outer: DayTask[] = [
      { categoryKind: "work", status: "Completed", start: "10:00", end: "14:00" },
      { categoryKind: "work", status: "Cancelled", start: "11:00", end: "12:00" },
    ];
    const nested = computeDayTotals(
      outer,
      { wake: "08:00", sleep: "18:00" },
      { nowMin: parseHm("18:00"), isToday: false },
    );
    assert.equal(nested.productiveMin, 4 * 60);

    const onlyCancelled = computeDayTotals(
      [{ categoryKind: "work", status: "Cancelled", start: "10:00", end: "12:00" }],
      { wake: "08:00", sleep: "18:00" },
      { nowMin: parseHm("18:00"), isToday: false },
    );
    assert.equal(onlyCancelled.productiveMin, 2 * 60);
  });

  it("open task today counts until now; open task on a past day counts 0", () => {
    const open: DayTask[] = [
      { categoryKind: "work", status: "In Progress", start: "10:00", end: null },
    ];
    const today = computeDayTotals(
      open,
      { wake: "08:00", sleep: null },
      { nowMin: parseHm("13:00"), isToday: true },
    );
    assert.equal(today.productiveMin, 3 * 60);

    const past = computeDayTotals(
      open,
      { wake: "08:00", sleep: "22:00" },
      { nowMin: parseHm("13:00"), isToday: false },
    );
    assert.equal(past.productiveMin, 0);
  });

  it("wake without sleep today → awake from wake until now (or last task end if later)", () => {
    const untilNow = computeDayTotals(
      [],
      { wake: "08:00", sleep: null },
      { nowMin: parseHm("11:00"), isToday: true },
    );
    assert.equal(untilNow.awakeMin, 3 * 60);
    assert.equal(untilNow.sleepMissing, true);

    const lastLater = computeDayTotals(
      [{ categoryKind: "work", status: "Completed", start: "10:00", end: "14:00" }],
      { wake: "08:00", sleep: null },
      { nowMin: parseHm("11:00"), isToday: true },
    );
    assert.equal(lastLater.awakeMin, 6 * 60);
  });

  it("hold then resume = two intervals; productive unions them minus breaks", () => {
    const totals = computeDayTotals(
      [
        { categoryKind: "work", status: "On Hold", start: "09:00", end: "10:00" },
        { categoryKind: "work", status: "Completed", start: "10:30", end: "12:00" },
        { categoryKind: "break", status: "Completed", start: "11:00", end: "11:15" },
      ],
      { wake: "08:00", sleep: "18:00" },
      { nowMin: parseHm("18:00"), isToday: false },
    );
    // 09–10 + 10:30–12 = 2.5h minus 15m break = 2.25h
    assert.equal(totals.productiveMin, 2 * 60 + 15);
  });

  it("overnight end earlier than start counts on the wake date", () => {
    const totals = computeDayTotals(
      [{ categoryKind: "work", status: "Completed", start: "21:00", end: "01:00" }],
      { wake: "08:00", sleep: "02:00" },
      { nowMin: parseHm("02:00"), isToday: false },
    );
    assert.equal(totals.productiveMin, 4 * 60);
  });

  it("past day without sleep still covers logged work as awake", () => {
    const totals = computeDayTotals(
      [{ categoryKind: "work", status: "Completed", start: "10:00", end: "14:00" }],
      { wake: "08:00", sleep: null },
      { nowMin: parseHm("17:00"), isToday: false },
    );
    assert.equal(totals.productiveMin, 4 * 60);
    assert.equal(totals.awakeMin, 6 * 60);
    assert.equal(totals.bufferMin, 2 * 60);
    assert.equal(totals.sleepMissing, true);
  });

  it("open overnight task today counts across midnight", () => {
    const totals = computeDayTotals(
      [{ categoryKind: "work", status: "In Progress", start: "22:00", end: null }],
      { wake: "08:00", sleep: null },
      { nowMin: parseHm("01:00"), isToday: true },
    );
    assert.equal(totals.productiveMin, 3 * 60);
  });

  it("off and vacation zero the day even if wake and work exist", () => {
    const raw = computeDayTotals(
      specTasks,
      { wake: "08:00", sleep: "22:00" },
      { nowMin: parseHm("22:00"), isToday: false },
    );
    const off = withDayStatus(raw, "off");
    assert.equal(off.productiveMin, 0);
    assert.equal(off.awakeMin, 0);
    const half = withDayStatus(raw, "half");
    assert.equal(half.productiveMin, raw.productiveMin);
  });

  it("time travelled stays the full trip while work during it still counts", () => {
    const philly = computeDayTotals(
      [
        { categoryKind: "travel", status: "Completed", start: "10:00", end: "14:00" },
        { categoryKind: "work", status: "Completed", start: "10:20", end: "11:30" },
        { categoryKind: "work", status: "Completed", start: "12:00", end: "16:00" },
        { categoryKind: "work", status: "Completed", start: "13:40", end: "15:00" },
      ],
      { wake: "10:00", sleep: "16:00" },
      { nowMin: parseHm("16:00"), isToday: false },
    );
    assert.equal(philly.travelMin, 4 * 60);
    assert.equal(philly.productiveMin, 5 * 60 + 10);
    assert.equal(philly.personalMin, 0);
    assert.equal(philly.bufferMin, 0);
    assert.equal(philly.awakeMin, 6 * 60);

    const carolina = computeDayTotals(
      [
        { categoryKind: "travel", status: "Completed", start: "05:00", end: "12:00" },
        { categoryKind: "work", status: "Completed", start: "10:00", end: "11:00" },
        { categoryKind: "personal", status: "Completed", start: "13:00", end: "13:30" },
        { categoryKind: "work", status: "Completed", start: "14:00", end: "16:00" },
        { categoryKind: "travel", status: "Completed", start: "18:00", end: "00:00" },
      ],
      { wake: "05:00", sleep: "00:00" },
      { nowMin: parseHm("00:00"), isToday: false },
    );
    assert.equal(carolina.awakeMin, 19 * 60);
    assert.equal(carolina.travelMin, 13 * 60);
    assert.equal(carolina.productiveMin, 3 * 60);
    assert.equal(carolina.personalMin, 30);
    assert.equal(carolina.bufferMin, 3 * 60 + 30);
  });

  it("local delivery is not productive and does not shrink when a call sits inside it", () => {
    const drop = computeDayTotals(
      [
        { categoryKind: "delivery", status: "Completed", start: "09:00", end: "09:30" },
        { categoryKind: "work", status: "Completed", start: "09:40", end: "12:00" },
      ],
      { wake: "08:00", sleep: "17:00" },
      { nowMin: parseHm("17:00"), isToday: false },
    );
    assert.equal(drop.deliveryMin, 30);
    assert.equal(drop.productiveMin, 2 * 60 + 20);
    assert.equal(drop.travelMin, 0);
    assert.equal(drop.bufferMin, 6 * 60 + 10);
    assert.equal(drop.awakeMin, 9 * 60);

    const withCall = computeDayTotals(
      [
        { categoryKind: "delivery", status: "Completed", start: "09:00", end: "09:30" },
        { categoryKind: "work", status: "Completed", start: "09:10", end: "09:20" },
      ],
      { wake: "09:00", sleep: "10:00" },
      { nowMin: parseHm("10:00"), isToday: false },
    );
    assert.equal(withCall.deliveryMin, 30);
    assert.equal(withCall.productiveMin, 10);
    assert.equal(withCall.bufferMin, 30);
    assert.equal(withCall.awakeMin, 60);
  });
});
