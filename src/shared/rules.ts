import type { BlockedSite } from "./types";

/**
 * Convert a list of blocked sites into declarativeNetRequest dynamic rules.
 * Each domain gets one rule. The `||domain^` filter anchors at a hostname
 * boundary, so it matches the domain itself and every subdomain (www., m., …).
 * Rules redirect navigation to the built-in blocked page.
 *
 * Rule IDs are the 1-based list position, so updateDynamicRules can target
 * them precisely. Because IDs are positional, use rulesNeedUpdate (which
 * compares content) to decide whether the live rules are out of date.
 */
export function buildRules(
  sites: BlockedSite[]
): chrome.declarativeNetRequest.Rule[] {
  const blockedUrl = chrome.runtime.getURL("blocked.html");

  return sites.map((site, i) => ({
    id: i + 1,
    priority: 1,
    action: {
      type: chrome.declarativeNetRequest.RuleActionType.REDIRECT,
      redirect: {
        url: `${blockedUrl}?domain=${encodeURIComponent(site.domain)}`,
      },
    },
    condition: {
      urlFilter: `||${site.domain}^`,
      resourceTypes: [
        chrome.declarativeNetRequest.ResourceType.MAIN_FRAME,
        chrome.declarativeNetRequest.ResourceType.SUB_FRAME,
      ],
    },
  }));
}

const ruleSignature = (r: chrome.declarativeNetRequest.Rule) =>
  `${r.id}|${r.condition.urlFilter}|${r.action.redirect?.url}`;

/**
 * True if the live rules differ from the desired ones. Compares content
 * (id, filter, redirect target), not just IDs: swapping one site for another
 * keeps the same positional IDs but changes the filter.
 */
export function rulesNeedUpdate(
  existing: chrome.declarativeNetRequest.Rule[],
  desired: chrome.declarativeNetRequest.Rule[]
): boolean {
  if (existing.length !== desired.length) return true;
  const existingSigs = new Set(existing.map(ruleSignature));
  return desired.some((r) => !existingSigs.has(ruleSignature(r)));
}

/** Returns true if the current local time falls within the schedule window. */
export function isWithinSchedule(
  now: Date,
  startHour: number,
  startMinute: number,
  endHour: number,
  endMinute: number,
  days: number[]
): boolean {
  const today = now.getDay();
  const yesterday = (today + 6) % 7;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;

  if (startMinutes === endMinutes) return false;

  // Same-day window, e.g. 09:00–17:00.
  if (startMinutes < endMinutes) {
    return (
      days.includes(today) &&
      currentMinutes >= startMinutes &&
      currentMinutes < endMinutes
    );
  }

  // Overnight window, e.g. 22:00–06:00. The selected day is the day the
  // window *starts*, so the after-midnight portion belongs to yesterday.
  return (
    (days.includes(today) && currentMinutes >= startMinutes) ||
    (days.includes(yesterday) && currentMinutes < endMinutes)
  );
}
