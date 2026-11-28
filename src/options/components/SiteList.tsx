import type { BlockedSite } from "../../shared/types";

interface Props {
  sites: BlockedSite[];
  onRemove: (id: string) => void;
}

export function SiteList({ sites, onRemove }: Props) {
  if (sites.length === 0) {
    return (
      <div className="empty-state">
        No sites blocked yet. Add one above or import a list.
      </div>
    );
  }

  return (
    <ul className="site-list">
      {sites.map((site) => (
        <li key={site.id} className="site-item">
          <span className="site-domain">{site.domain}</span>
          <button
            className="btn btn-ghost"
            onClick={() => onRemove(site.id)}
            title={`Remove ${site.domain}`}
          >
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}
