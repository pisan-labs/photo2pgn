// The HintWise footer must be embedded byte for byte, once, in the source
// index.html (a declarative shadow root only renders when parsed as HTML).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { faviconHref, faviconSvg, logoSvg } from "./logo";

const html = readFileSync("index.html", "utf8");

describe("HintWise footer", () => {
  it("appears once, unchanged, after #root", () => {
    const open = "<site-footer data-site-footer>";
    const close = "</site-footer>";
    expect(html.split(open)).toHaveLength(2);
    const start = html.indexOf(open);
    const markup = html.slice(start, html.indexOf(close, start) + close.length);
    expect(createHash("sha256").update(markup).digest("hex")).toBe(
      "443302872b817fb63aab05e983c6a355347fb77f05d8575409284fb03caf51cc",
    );
    expect(start).toBeGreaterThan(html.indexOf('<div id="root">'));
    expect(start).toBeLessThan(html.indexOf("</body>"));
  });
  it("uses photo2pgn's own logo as the favicon (owner, 15 Nov), not the HintWise one", () => {
    expect(faviconSvg(html)).toBe(logoSvg());
    expect(html).not.toContain("%23312E81");
    // A valid URL (html-validation-2026-12-06, group 1): no bare space, <, > or #, which also cuts the icon short.
    expect(faviconHref(html)).not.toMatch(/[\s<>#]/);
  });
  it("has no printable scoresheet any more (owner, 12 Nov)", () => {
    expect(() => readFileSync("public/scoresheet.html")).toThrow();
  });
});
