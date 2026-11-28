import { useEffect, useState } from "react";
import { getStorageData, saveSites } from "../shared/storage";
import { normalizeDomain } from "../shared/domain";
import { describeBlockedSiteStatus, getScheduleState } from "../shared/status";

type Status =
  | { kind: "loading" }
  | { kind: "unsupported" }
  | { kind: "ready"; hostname: string; blocked: boolean; note: string };

export default function Popup() {
  const [status, setStatus] = useState<Status>({ kind: "loading" });

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      const url = tabs[0]?.url;
      try {
        const parsed = new URL(url ?? "");
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          throw new Error("unsupported");
        }
        const hostname = normalizeDomain(parsed.hostname);
        const { sites, schedule } = await getStorageData();
        const now = new Date();
        setStatus({
          kind: "ready",
          hostname,
          blocked: sites.some((s) => s.domain === hostname),
          note: describeBlockedSiteStatus(getScheduleState(now, schedule), now),
        });
      } catch {
        setStatus({ kind: "unsupported" });
      }
    });
  }, []);

  // Add-only by design: removing a site is deliberately a trip to the
  // settings page, so a moment of temptation can't undo the block.
  const block = async () => {
    if (status.kind !== "ready") return;
    const { sites } = await getStorageData();
    if (!sites.some((s) => s.domain === status.hostname)) {
      await saveSites([
        ...sites,
        { id: crypto.randomUUID(), domain: status.hostname },
      ]);
    }
    setStatus({ ...status, blocked: true });
  };

  return (
    <div style={{ width: 280, padding: 16 }}>
      <h2 className="card-title">🦁 BeastBlocker</h2>

      {status.kind === "loading" && (
        <p style={{ color: "var(--text-muted)" }}>Loading…</p>
      )}

      {status.kind === "unsupported" && (
        <p style={{ color: "var(--text-muted)" }}>
          This page can't be blocked.
        </p>
      )}

      {status.kind === "ready" && (
        <>
          <p style={{ marginBottom: 12, wordBreak: "break-all" }}>
            {status.hostname}
          </p>
          <button
            className="btn btn-secondary"
            onClick={block}
            disabled={status.blocked}
          >
            {status.blocked ? "Already blocked" : "+ Block this site"}
          </button>
          {status.blocked && (
            <p
              style={{
                marginTop: 12,
                fontSize: 13,
                color: "var(--text-muted)",
              }}
            >
              {status.note}
            </p>
          )}
        </>
      )}

      <p style={{ marginTop: 16 }}>
        <a href="#" onClick={(e) => { e.preventDefault(); chrome.runtime.openOptionsPage(); }}>
          Open settings
        </a>
      </p>
    </div>
  );
}
