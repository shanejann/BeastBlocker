import { describe, expect, it } from "vitest";
import { normalizeDomain } from "./domain";

describe("normalizeDomain", () => {
  it("leaves a bare hostname unchanged", () => {
    expect(normalizeDomain("reddit.com")).toBe("reddit.com");
  });

  it("lowercases", () => {
    expect(normalizeDomain("Reddit.COM")).toBe("reddit.com");
  });

  it("trims surrounding whitespace", () => {
    expect(normalizeDomain("  reddit.com \t")).toBe("reddit.com");
  });

  it("strips http and https schemes", () => {
    expect(normalizeDomain("http://reddit.com")).toBe("reddit.com");
    expect(normalizeDomain("https://reddit.com")).toBe("reddit.com");
    expect(normalizeDomain("HTTPS://Reddit.com")).toBe("reddit.com");
  });

  it("strips paths", () => {
    expect(normalizeDomain("reddit.com/r/programming")).toBe("reddit.com");
    expect(normalizeDomain("https://reddit.com/")).toBe("reddit.com");
  });

  it("strips query strings and fragments", () => {
    expect(normalizeDomain("reddit.com?ref=x")).toBe("reddit.com");
    expect(normalizeDomain("reddit.com#top")).toBe("reddit.com");
    expect(normalizeDomain("https://reddit.com/a?b=c#d")).toBe("reddit.com");
  });

  it("strips ports", () => {
    expect(normalizeDomain("localhost:3000")).toBe("localhost");
    expect(normalizeDomain("https://example.com:8443/path")).toBe(
      "example.com"
    );
  });

  it("strips credentials", () => {
    expect(normalizeDomain("https://user:pass@example.com/")).toBe(
      "example.com"
    );
  });

  it("strips a trailing dot", () => {
    expect(normalizeDomain("example.com.")).toBe("example.com");
  });

  it("keeps subdomains, including www", () => {
    expect(normalizeDomain("www.reddit.com")).toBe("www.reddit.com");
    expect(normalizeDomain("old.reddit.com")).toBe("old.reddit.com");
  });

  it("returns an empty string for empty or whitespace-only input", () => {
    expect(normalizeDomain("")).toBe("");
    expect(normalizeDomain("   ")).toBe("");
  });

  it("returns an empty string when only a scheme or path is given", () => {
    expect(normalizeDomain("https://")).toBe("");
    expect(normalizeDomain("/just/a/path")).toBe("");
  });

  it("is idempotent", () => {
    const once = normalizeDomain("https://User@Example.com:80/x?y#z");
    expect(normalizeDomain(once)).toBe(once);
  });
});
