import type { StorageData, BlockedSite, Schedule } from "./types";
import { DEFAULT_STORAGE } from "./types";

/** Read all persisted data from chrome.storage.local (never leaves the device). */
export function getStorageData(): Promise<StorageData> {
  return new Promise((resolve) => {
    chrome.storage.local.get(DEFAULT_STORAGE, (result) => {
      resolve(result as StorageData);
    });
  });
}

/** Persist an arbitrary partial update to chrome.storage.local. */
export function setStorageData(data: Partial<StorageData>): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.set(data, resolve);
  });
}

/** Replace the entire blocked-sites list. */
export function saveSites(sites: BlockedSite[]): Promise<void> {
  return setStorageData({ sites });
}

/** Replace the schedule. */
export function saveSchedule(schedule: Schedule): Promise<void> {
  return setStorageData({ schedule });
}
