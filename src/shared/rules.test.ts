import { describe, expect, it } from "vitest";
import { isWithinSchedule } from "./rules";

const WEEKDAYS = [1, 2, 3, 4, 5];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

// 2024-01-01 is a Monday (getDay() === 1). Local time, to match the code.
const at = (day: number, hour: number, minute = 0) =>
  new Date(2024, 0, day, hour, minute); // day 1 = Mon, 6 = Sat, 7 = Sun

const check = (
  now: Date,
  start: [number, number],
  end: [number, number],
  days: number[]
) => isWithinSchedule(now, start[0], start[1], end[0], end[1], days);

describe("isWithinSchedule — same-day window (09:00–17:00, Mon–Fri)", () => {
  const run = (now: Date) => check(now, [9, 0], [17, 0], WEEKDAYS);

  it("is active inside the window", () => {
    expect(run(at(1, 12))).toBe(true);
  });

  it("includes the start minute", () => {
    expect(run(at(1, 9, 0))).toBe(true);
  });

  it("excludes the end minute", () => {
    expect(run(at(1, 17, 0))).toBe(false);
    expect(run(at(1, 16, 59))).toBe(true);
  });

  it("is inactive before and after the window", () => {
    expect(run(at(1, 8, 59))).toBe(false);
    expect(run(at(1, 23, 0))).toBe(false);
  });

  it("is inactive on unselected days", () => {
    expect(run(at(6, 12))).toBe(false); // Saturday
    expect(run(at(7, 12))).toBe(false); // Sunday
  });

  it("is never active with no days selected", () => {
    expect(check(at(1, 12), [9, 0], [17, 0], [])).toBe(false);
  });
});

describe("isWithinSchedule — overnight window (22:00–06:00)", () => {
  // Selected day is the day the window starts.
  const run = (now: Date, days = WEEKDAYS) =>
    check(now, [22, 0], [6, 0], days);

  it("is active late evening on a selected day", () => {
    expect(run(at(1, 23))).toBe(true); // Mon 23:00
    expect(run(at(1, 22, 0))).toBe(true); // start minute included
  });

  it("is active after midnight when the previous day was selected", () => {
    expect(run(at(2, 3))).toBe(true); // Tue 03:00 (window began Mon)
    expect(run(at(2, 5, 59))).toBe(true);
  });

  it("excludes the end minute", () => {
    expect(run(at(2, 6, 0))).toBe(false);
  });

  it("is inactive during the daytime gap", () => {
    expect(run(at(1, 12))).toBe(false);
    expect(run(at(1, 21, 59))).toBe(false);
  });

  it("does not start on an unselected day", () => {
    expect(run(at(6, 23))).toBe(false); // Sat 23:00, Sat not selected
  });

  it("does not carry past midnight from an unselected day", () => {
    // Sunday 03:00: window would have started Saturday, which isn't selected.
    expect(run(at(7, 3))).toBe(false);
  });

  it("carries Friday's window into Saturday morning", () => {
    expect(run(at(6, 3))).toBe(true); // Sat 03:00, Fri selected
  });

  it("wraps from Saturday into Sunday", () => {
    // Sat (6) selected → Sunday 03:00 is still inside that window.
    expect(run(at(7, 3), [6])).toBe(true);
  });

  it("handles every day selected", () => {
    expect(run(at(3, 2), ALL_DAYS)).toBe(true);
    expect(run(at(3, 12), ALL_DAYS)).toBe(false);
  });
});

describe("isWithinSchedule — edge cases", () => {
  it("is never active when start equals end", () => {
    expect(check(at(1, 9), [9, 0], [9, 0], ALL_DAYS)).toBe(false);
    expect(check(at(1, 12), [9, 0], [9, 0], ALL_DAYS)).toBe(false);
  });

  it("respects minute precision", () => {
    expect(check(at(1, 9, 29), [9, 30], [10, 15], ALL_DAYS)).toBe(false);
    expect(check(at(1, 9, 30), [9, 30], [10, 15], ALL_DAYS)).toBe(true);
    expect(check(at(1, 10, 14), [9, 30], [10, 15], ALL_DAYS)).toBe(true);
    expect(check(at(1, 10, 15), [9, 30], [10, 15], ALL_DAYS)).toBe(false);
  });
});
