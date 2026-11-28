# 🦁 BeastBlocker

A lean, free Chrome extension that blocks distracting websites on a weekly schedule.

I built it because most site blockers either cost money or ask for more access to my browsing than I'm comfortable giving. BeastBlocker has no accounts, no analytics and no network calls, and the whole thing is a few hundred lines you can read in an afternoon.

<!-- TODO: add a screenshot or short GIF of the options page and the blocked page -->

## Features

- **Weekly schedule:** pick a time window and the days it applies to. Overnight windows (e.g. 22:00–06:00) are supported.
- **Blocked sites list:** add sites by hand, import a `.txt` file (one domain per line, `#` lines ignored), or block the site you're on from the toolbar popup.
- **Subdomains included:** blocking `reddit.com` also blocks `www.reddit.com`, `old.reddit.com`, and so on.
- **Friendly block page:** a redirect page shows the blocked domain and a nudge to do something else.

## Install (unpacked)

Requires Node 18 or later.

```bash
npm install
npm run build
```

Then in Chrome open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and choose the `dist/` folder.

Blocking is **off until you enable the schedule** in the settings page (click the extension's *Open settings* link, or right-click the icon → *Options*).

## Development

```bash
npm run build  # Build a package that can be loaded into chrome or chromium extensions.
npm run dev    # rebuild on change (reload the extension in chrome://extensions)
npm test       # run unit tests
npx tsc --noEmit
```

## How it works

| Piece | Role |
|---|---|
| `src/background/service-worker.ts` | Re-evaluates the schedule on install, browser startup, every minute (via `chrome.alarms`) and whenever settings change. Adds or removes blocking rules accordingly. |
| `src/shared/rules.ts` | Pure logic: `isWithinSchedule` (time window, overnight handling), `buildRules` (sites → rules) and `rulesNeedUpdate` (skip redundant rule writes). |
| `src/shared/domain.ts` | `normalizeDomain`: turns pasted URLs into bare hostnames. |
| `src/options/` | React settings page: schedule, site list, import. |
| `src/popup/` | React toolbar popup for blocking the current site. |
| `public/blocked.html` | Page users are redirected to. |

Blocking uses Manifest V3's [`declarativeNetRequest`](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest) redirect rules. The browser applies them itself, so the extension never reads page content or intercepts requests in JavaScript. The service worker is stateless: every run recomputes the desired state from storage, so it survives Chrome shutting the worker down.

**Stack:** TypeScript, React 18, Vite with `vite-plugin-web-extension`, Vitest.

## Privacy

- No analytics, telemetry, accounts or remote requests.
- Your site list and schedule are stored with `chrome.storage.local`, so they stay on your device. They are not synced or sent anywhere.
- Permissions requested, and why:
  - `declarativeNetRequest` / `declarativeNetRequestWithHostAccess`: to redirect blocked sites. Redirects need host access.
  - `<all_urls>` host access: so a redirect can apply to whichever site you choose to block.
  - `storage`: to save your settings.
  - `alarms`: to re-check the schedule each minute.
  - `tabs` / `activeTab`: so the popup can read the current tab's address.

## Limitations

- Blocking applies on navigation. A tab already open on a site isn't kicked off until it loads another page.
- The schedule has one time window per week, applied to the selected days.
- There's no friction for turning it off. It's a self-discipline tool, not a parental control.
- Chrome and Chromium-based browsers only.

## License

[MIT](LICENSE)

## Tests

Unit tests cover the schedule logic (including overnight windows and day rollover), rule generation, rule diffing and domain normalization. The service worker and UI are not covered by automated tests.
