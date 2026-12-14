// The response headers netlify.toml gives every page (TR-photo2pgn-2): no other
// site may frame them, and the policy that says so restricts nothing else.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/** The header values of each [[headers]] block, by its `for` path. */
function headerBlocks(toml: string): Map<string, Record<string, string>> {
  const blocks = new Map<string, Record<string, string>>();
  for (const part of toml.split(/^\[\[headers\]\]\s*$/m).slice(1)) {
    const body = part.split(/^\[\[(?!headers\]\])/m)[0];
    const path = body.match(/^\s*for\s*=\s*"([^"]+)"/m)?.[1];
    const values: Record<string, string> = {};
    const start = body.indexOf("[headers.values]");
    for (const line of body.slice(start).split("\n").slice(1)) {
      const m = line.match(/^\s*([A-Za-z-]+)\s*=\s*"(.*)"\s*$/);
      if (m) values[m[1]] = m[2];
    }
    if (path) blocks.set(path, values);
  }
  return blocks;
}

describe("netlify.toml headers", () => {
  const blocks = headerBlocks(readFileSync("netlify.toml", "utf8"));
  const all = blocks.get("/*") ?? {};

  it("refuse framing on every page, in both the modern and the older header", () => {
    expect(all["Content-Security-Policy"]).toBe("frame-ancestors 'none'");
    expect(all["X-Frame-Options"]).toBe("DENY");
  });
  it("keep the headers that were there", () => {
    expect(all).toMatchObject({
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(self), microphone=(), geolocation=()",
    });
    expect(all["Cross-Origin-Opener-Policy"]).toBeUndefined(); // Chess TD sends the game back through window.opener
  });
  it("set no other policy: scripts, styles and connections are not restricted by this change", () => {
    for (const [path, values] of blocks) {
      const csp = values["Content-Security-Policy"];
      if (path !== "/*") expect(csp, path).toBeUndefined();
      else expect(csp.split(";").map((d) => d.trim().split(/\s+/)[0])).toEqual(["frame-ancestors"]);
    }
    expect(blocks.get("/manifest.webmanifest")).toEqual({ "Content-Type": "application/manifest+json" });
  });
});
