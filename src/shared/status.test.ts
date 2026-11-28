import { describe, expect, it } from "vitest";
import { describeBlockedSiteStatus, getScheduleState } from "./status";
import type { Schedule } from "./types";

// 2024-01-01 is a Monday. Local time, to match the code under test.
const at = (day: number, hour: number, minute = 0) =>
  new Date(2024, 0, day, hour, minute);

const schedule = (patch: Partial<Schedule> = {}): Schedule => ({
  enabled: true,
  startHour: 9,
  startMinute: 0,
  endHour: 17,
  endMinute: 0,
  days: [1, 2, 3, 4, 5],
  ...patch,
});

const describe_ = (now: Date, s: Schedule) =>
  describeBlockedSiteStatus(getScheduleState(now, s), now);

describe("getScheduleState", () => {
  it("is disabled when the schedule is off, even inside the window", () => {
    expect(getScheduleState(at(1, 12), schedule({ enabled: false }))).toEqual({
      kind: "disabled",
    });
  });

  it("is active inside the window and reports the end time", () => {
    expect(getScheduleState(at(1, 12), schedule())).toEqual({
      kind: "active",
      endHour: 17,
      endMinute: 0,
    });
  });

  it("reports later today when before the window on a selected day", () => {
    const state = getScheduleState(at(1, 7), schedule());
    expect(state).toEqual({ kind: "inactive", nextStart: at(1, 9) });
  });

  it("reports tomorrow when after the window", () => {
    const state = getScheduleState(at(1, 18), schedule());
    expect(state).toEqual({ kind: "inactive", nextStart: at(2, 9) });
  });

  it("skips the weekend: Friday evening resumes Monday", () => {
    const state = getScheduleState(at(5, 18), schedule());
    expect(state).toEqual({ kind: "inactive", nextStart: at(8, 9) });
  });

  it("on a weekend, resumes Monday", () => {
    const state = getScheduleState(at(6, 12), schedule()); // Saturday
    expect(state).toEqual({ kind: "inactive", nextStart: at(8, 9) });
  });

  it("at the exact end minute, is no longer active", () => {
    expect(getScheduleState(at(1, 17, 0), schedule()).kind).toBe("inactive");
  });

  it("finds the next start when only today's weekday is selected", () => {
    // Only Mondays, and it's Monday after the window: next is next Monday.
    const state = getScheduleState(at(1, 18), schedule({ days: [1] }));
    expect(state).toEqual({ kind: "inactive", nextStart: at(8, 9) });
  });

  it("has no next start when no days are selected", () => {
    expect(getScheduleState(at(1, 12), schedule({ days: [] }))).toEqual({
      kind: "inactive",
      nextStart: null,
    });
  });

  it("has no next start when start equals end", () => {
    const s = schedule({ endHour: 9, endMinute: 0 });
    expect(getScheduleState(at(1, 12), s)).toEqual({
      kind: "inactive",
      nextStart: null,
    });
  });

  describe("overnight window (22:00–06:00)", () => {
    const night = schedule({
      startHour: 22,
      endHour: 6,
      days: [1], // Mondays
    });

    it("is active after midnight and reports the end time", () => {
      expect(getScheduleState(at(2, 3), night)).toEqual({
        kind: "active",
        endHour: 6,
        endMinute: 0,
      });
    });

    it("during the daytime gap, resumes at the next selected evening", () => {
      const state = getScheduleState(at(2, 12), night); // Tuesday noon
      expect(state).toEqual({ kind: "inactive", nextStart: at(8, 22) });
    });
  });
});

describe("describeBlockedSiteStatus", () => {
  it("explains a disabled schedule", () => {
    expect(describe_(at(1, 12), schedule({ enabled: false }))).toBe(
      "The schedule is off, so this site isn't being blocked."
    );
  });

  it("states the end time when active", () => {
    expect(describe_(at(1, 12), schedule())).toBe(
      "Blocking is active until 17:00."
    );
  });

  it("pads single-digit hours and minutes", () => {
    const s = schedule({ endHour: 9, endMinute: 5, startHour: 8 });
    expect(describe_(at(1, 8, 30), s)).toBe("Blocking is active until 09:05.");
  });

  it("says 'today' when blocking resumes later today", () => {
    expect(describe_(at(1, 7), schedule())).toContain("resumes today at 09:00.");
  });

  it("says 'tomorrow' when blocking resumes the next day", () => {
    expect(describe_(at(1, 18), schedule())).toContain(
      "resumes tomorrow at 09:00."
    );
  });

  it("names the weekday when blocking resumes further out", () => {
    const text = describe_(at(6, 12), schedule()); // Saturday
    expect(text).toContain("resumes Monday at 09:00.");
    expect(text).toContain("Outside your schedule");
  });

  it("explains when no days are selected", () => {
    expect(describe_(at(1, 12), schedule({ days: [] }))).toBe(
      "No blocking days are selected, so this site isn't being blocked."
    );
  });
});
