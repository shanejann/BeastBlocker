export interface BlockedSite {
  /** Unique identifier (random string). */
  id: string;
  /** Bare hostname, e.g. "reddit.com". No scheme, no trailing slash. */
  domain: string;
}

/**
 * Weekly schedule for when blocking is active.
 * Hours and minutes are in 24-hour local time.
 * days: 0 = Sunday … 6 = Saturday (matches Date.prototype.getDay()).
 */
export interface Schedule {
  enabled: boolean;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  /** Which days of the week blocking is active. */
  days: number[];
}

export interface StorageData {
  sites: BlockedSite[];
  schedule: Schedule;
}

export const DEFAULT_SCHEDULE: Schedule = {
  enabled: false,
  startHour: 9,
  startMinute: 0,
  endHour: 17,
  endMinute: 0,
  days: [1, 2, 3, 4, 5], // Mon–Fri
};

export const DEFAULT_STORAGE: StorageData = {
  sites: [],
  schedule: DEFAULT_SCHEDULE,
};
