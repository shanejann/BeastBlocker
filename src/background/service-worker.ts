import { getStorageData } from "../shared/storage";
import { buildRules, isWithinSchedule, rulesNeedUpdate } from "../shared/rules";
import type { StorageData } from "../shared/types";

const ALARM_NAME = "beast-blocker-tick";

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function enforceSchedule(): Promise<void> {
  const data: StorageData = await getStorageData();
  const { sites, schedule } = data;

  const shouldBlock =
    schedule.enabled &&
    sites.length > 0 &&
    isWithinSchedule(
      new Date(),
      schedule.startHour,
      schedule.startMinute,
      schedule.endHour,
      schedule.endMinute,
      schedule.days
    );

  // Fetch existing dynamic rules to diff against
  const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
  const existingIds = existingRules.map((r) => r.id);

  if (shouldBlock) {
    const newRules = buildRules(sites);

    // Only update if rules actually changed to avoid unnecessary writes.
    if (rulesNeedUpdate(existingRules, newRules)) {
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: existingIds,
        addRules: newRules,
      });
    }
  } else {
    // Outside schedule window — remove all dynamic rules
    if (existingIds.length > 0) {
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: existingIds,
        addRules: [],
      });
    }
  }
}

function ensureAlarm(): void {
  chrome.alarms.get(ALARM_NAME, (alarm) => {
    if (!alarm) {
      chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });
    }
  });
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(() => {
  ensureAlarm();
  enforceSchedule();
});

chrome.runtime.onStartup.addListener(() => {
  ensureAlarm();
  enforceSchedule();
});

// ─── Alarm tick ───────────────────────────────────────────────────────────────

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    enforceSchedule();
  }
});

// ─── React to storage changes from the options page ───────────────────────────

chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === "local") {
    // Re-evaluate immediately whenever the user changes settings
    enforceSchedule();
  }
});
