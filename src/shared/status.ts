import { isWithinSchedule } from "./rules";
import type { Schedule } from "./types";

export type ScheduleState =
  | { kind: "disabled" }
  | { kind: "active"; endHour: number; endMinute: number }
  | { kind: "inactive"; nextStart: Date | null };

/** Work out whether blocking is active right now, and if not, when it resumes. */
export function getScheduleState(now: Date, schedule: Schedule): ScheduleState {
  if (!schedule.enabled) return { kind: "disabled" };

  const { startHour, startMinute, endHour, endMinute, days } = schedule;

  if (isWithinSchedule(now, startHour, startMinute, endHour, endMinute, days)) {
    return { kind: "active", endHour, endMinute };
  }

  // A window with identical start and end never blocks, so there is no
  // "next start" to report.
  const emptyWindow = startHour === endHour && startMinute === endMinute;
  if (!emptyWindow) {
    // The selected day is the day a window *starts*, so look for the next
    // selected day whose start time is still in the future (today included).
    for (let offset = 0; offset <= 7; offset++) {
      const candidate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + offset,
        startHour,
        startMinute
      );
      if (days.includes(candidate.getDay()) && candidate > now) {
        return { kind: "inactive", nextStart: candidate };
      }
    }
  }

  return { kind: "inactive", nextStart: null };
}

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const pad = (n: number) => String(n).padStart(2, "0");

function describeWhen(target: Date, now: Date): string {
  const time = `${pad(target.getHours())}:${pad(target.getMinutes())}`;
  const dayDiff = Math.round(
    (new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime() -
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
      86_400_000
  );
  if (dayDiff === 0) return `today at ${time}`;
  if (dayDiff === 1) return `tomorrow at ${time}`;
  return `${DAY_NAMES[target.getDay()]} at ${time}`;
}

/** Human-readable explanation for a site that is on the block list. */
export function describeBlockedSiteStatus(
  state: ScheduleState,
  now: Date
): string {
  switch (state.kind) {
    case "disabled":
      return "The schedule is off, so this site isn't being blocked.";
    case "active":
      return `Blocking is active until ${pad(state.endHour)}:${pad(state.endMinute)}.`;
    case "inactive":
      return state.nextStart
        ? `Outside your schedule, so this site isn't blocked right now. Blocking resumes ${describeWhen(state.nextStart, now)}.`
        : "No blocking days are selected, so this site isn't being blocked.";
  }
}
