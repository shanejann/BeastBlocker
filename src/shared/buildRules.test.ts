import { beforeAll, describe, expect, it } from "vitest";
import { buildRules, rulesNeedUpdate } from "./rules";
import type { BlockedSite } from "./types";

const EXT_URL = "chrome-extension://abc123/blocked.html";

// Minimal stand-in for the parts of the chrome API buildRules touches.
beforeAll(() => {
  (globalThis as any).chrome = {
    runtime: { getURL: (path: string) => `chrome-extension://abc123/${path}` },
    declarativeNetRequest: {
      RuleActionType: { REDIRECT: "redirect" },
      ResourceType: { MAIN_FRAME: "main_frame", SUB_FRAME: "sub_frame" },
    },
  };
});

const site = (domain: string, id = domain): BlockedSite => ({ id, domain });

describe("buildRules", () => {
  it("returns no rules for an empty list", () => {
    expect(buildRules([])).toEqual([]);
  });

  it("creates one hostname-anchored rule per domain", () => {
    const rules = buildRules([site("reddit.com"), site("www.example.com")]);

    // `||domain^` already covers subdomains such as www., so no extra rule.
    expect(rules.map((r) => r.condition.urlFilter)).toEqual([
      "||reddit.com^",
      "||www.example.com^",
    ]);
  });

  it("assigns sequential 1-based IDs", () => {
    const rules = buildRules([site("a.com"), site("b.com"), site("c.com")]);

    expect(rules.map((r) => r.id)).toEqual([1, 2, 3]);
  });

  it("redirects to the blocked page with the domain as a query param", () => {
    const [rule] = buildRules([site("reddit.com")]);

    expect(rule.action.type).toBe("redirect");
    expect(rule.action.redirect?.url).toBe(`${EXT_URL}?domain=reddit.com`);
  });

  it("URL-encodes the domain in the redirect", () => {
    const [rule] = buildRules([site("a&b=c.com")]);

    expect(rule.action.redirect?.url).toBe(
      `${EXT_URL}?domain=${encodeURIComponent("a&b=c.com")}`
    );
  });

  it("only applies to main-frame and sub-frame requests", () => {
    for (const rule of buildRules([site("reddit.com")])) {
      expect(rule.condition.resourceTypes).toEqual(["main_frame", "sub_frame"]);
    }
  });

  it("gives every rule a unique, positive integer ID", () => {
    const rules = buildRules([
      site("a.com"),
      site("www.b.com"),
      site("c.com"),
    ]);
    const ids = rules.map((r) => r.id);

    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(Number.isInteger(id)).toBe(true);
      expect(id).toBeGreaterThan(0);
    }
  });

  it("produces deterministic output for the same input", () => {
    const sites = [site("a.com"), site("b.com")];

    expect(buildRules(sites)).toEqual(buildRules(sites));
  });

  it("assigns IDs by list position, so reordering changes which domain owns an ID", () => {
    // This is why the service worker compares rule content, not just IDs.
    const first = buildRules([site("a.com"), site("b.com")]);
    const swapped = buildRules([site("b.com"), site("a.com")]);

    expect(first.map((r) => r.id)).toEqual(swapped.map((r) => r.id));
    expect(first[0].condition.urlFilter).not.toBe(
      swapped[0].condition.urlFilter
    );
  });

  it("uses the same priority for all rules", () => {
    const priorities = buildRules([site("a.com"), site("b.com")]).map(
      (r) => r.priority
    );

    expect(new Set(priorities)).toEqual(new Set([1]));
  });
});

describe("rulesNeedUpdate", () => {
  const rulesFor = (...domains: string[]) => buildRules(domains.map((d) => site(d)));

  it("is false when live rules match the desired rules", () => {
    expect(rulesNeedUpdate(rulesFor("a.com", "b.com"), rulesFor("a.com", "b.com"))).toBe(false);
  });

  it("is false when both sets are empty", () => {
    expect(rulesNeedUpdate([], [])).toBe(false);
  });

  it("is true when a site is added", () => {
    expect(rulesNeedUpdate(rulesFor("a.com"), rulesFor("a.com", "b.com"))).toBe(true);
  });

  it("is true when a site is removed", () => {
    expect(rulesNeedUpdate(rulesFor("a.com", "b.com"), rulesFor("a.com"))).toBe(true);
  });

  it("is true when going from no rules to some rules", () => {
    expect(rulesNeedUpdate([], rulesFor("a.com"))).toBe(true);
  });

  // Regression: bug 1. Same count and same IDs, but a different domain.
  it("is true when one site is swapped for another (same count, same IDs)", () => {
    const existing = rulesFor("a.com", "b.com");
    const desired = rulesFor("a.com", "c.com");

    expect(existing.map((r) => r.id)).toEqual(desired.map((r) => r.id));
    expect(rulesNeedUpdate(existing, desired)).toBe(true);
  });

  it("is true when sites are reordered", () => {
    expect(rulesNeedUpdate(rulesFor("a.com", "b.com"), rulesFor("b.com", "a.com"))).toBe(true);
  });
});
