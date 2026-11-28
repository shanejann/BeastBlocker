import { useEffect, useState } from "react";
import type { BlockedSite, Schedule, StorageData } from "../shared/types";
import { DEFAULT_STORAGE } from "../shared/types";
import { getStorageData, saveSites, saveSchedule } from "../shared/storage";
import { normalizeDomain } from "../shared/domain";
import { ScheduleForm } from "./components/ScheduleForm";
import { SiteList } from "./components/SiteList";
import { AddSiteForm } from "./components/AddSiteForm";
import { FileImport } from "./components/FileImport";

export default function App() {
  const [data, setData] = useState<StorageData>(DEFAULT_STORAGE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getStorageData().then((stored) => {
      setData(stored);
      setLoading(false);
    });
  }, []);

  // ── Schedule ────────────────────────────────────────────────────────────────

  const handleScheduleChange = (schedule: Schedule) => {
    setData((prev) => ({ ...prev, schedule }));
    saveSchedule(schedule);
  };

  // ── Sites ───────────────────────────────────────────────────────────────────

  const handleAddSite = (domain: string) => {
    const trimmed = normalizeDomain(domain);
    if (!trimmed) return;
    if (data.sites.some((s) => s.domain === trimmed)) return;

    const updated: BlockedSite[] = [
      ...data.sites,
      { id: crypto.randomUUID(), domain: trimmed },
    ];
    setData((prev) => ({ ...prev, sites: updated }));
    saveSites(updated);
  };

  const handleRemoveSite = (id: string) => {
    const updated = data.sites.filter((s) => s.id !== id);
    setData((prev) => ({ ...prev, sites: updated }));
    saveSites(updated);
  };

  const handleImport = (domains: string[]) => {
    const existing = new Set(data.sites.map((s) => s.domain));
    const newSites: BlockedSite[] = domains
      .map(normalizeDomain)
      .filter((d) => d.length > 0 && !existing.has(d))
      .map((d) => ({ id: crypto.randomUUID(), domain: d }));

    if (newSites.length === 0) return;

    const updated = [...data.sites, ...newSites];
    setData((prev) => ({ ...prev, sites: updated }));
    saveSites(updated);
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="page">
        <p style={{ color: "var(--text-muted)" }}>Loading…</p>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <div className="logo-mark">🦁</div>
        <div>
          <h1>BeastBlocker</h1>
          <p className="tagline">Block distracting sites on your schedule.</p>
        </div>
      </header>

      {/* ── Schedule ── */}
      <section className="card">
        <h2 className="card-title">
          <span>⏰</span> Schedule
        </h2>
        <ScheduleForm
          schedule={data.schedule}
          onChange={handleScheduleChange}
        />
      </section>

      {/* ── Blocked Sites ── */}
      <section className="card">
        <h2 className="card-title">
          <span>🚫</span> Blocked Sites
          <span
            style={{
              marginLeft: "auto",
              fontSize: "13px",
              color: "var(--text-muted)",
              fontWeight: 400,
            }}
          >
            {data.sites.length} site{data.sites.length !== 1 ? "s" : ""}
          </span>
        </h2>

        {/* Manual add (use the toolbar popup to block the current tab) */}
        <AddSiteForm onAdd={handleAddSite} />

        <hr className="divider" />

        {/* File import */}
        <FileImport onImport={handleImport} />

        <hr className="divider" />

        {/* List */}
        <SiteList sites={data.sites} onRemove={handleRemoveSite} />
      </section>
    </div>
  );
}
