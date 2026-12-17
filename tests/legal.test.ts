// The terms, refund and privacy pages (published from public/ on 15 Nov, owner;
// also at /terms, /refunds, /privacy): the HintWise footer byte for byte, the
// seller and its reseller named, and the numbers taken from src/lib/credits.ts.
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { CREDIT_PACKS, FREE_PER_DAY, FREE_PER_WEEK, REFUND_DAYS, packLabel } from "../src/lib/credits";
import { faviconHref, faviconSvg, logoSvg } from "./logo";

const FOOTER_SHA = "443302872b817fb63aab05e983c6a355347fb77f05d8575409284fb03caf51cc";
const PAGES = ["terms", "refunds", "privacy"] as const;
const read = (slug: string) => readFileSync(`public/${slug}.html`, "utf8");
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ");

/**
 * Every outside host the app's code names: a party on the privacy page's
 * "Who else handles your data", or null for a link the person may follow (no
 * data goes there unless they do) and addresses that are not services. A host
 * added to the code fails the test below until it is placed here.
 */
const HOSTS: Record<string, string | null> = {
  "auth.hintwise.org": "Supabase", // HintWise sign-in, the database, the gateway and the visit counts
  "challenges.cloudflare.com": "Cloudflare", // Turnstile (src/lib/auth.ts TURNSTILE_SCRIPT), only when the sign-in service asks; Cloudflare also carries auth.hintwise.org for Supabase
  "cdn.paddle.com": "Paddle",
  "api.paddle.com": "Paddle",
  "lichess.org": "Lichess", // "Open in Lichess" posts the game
  "chesstd.hintwise.org": "Chess TD", // "Send to Chess TD" (src/lib/handoff.ts)
  "www.chess.com": null, // opened in a new tab; the person pastes the PGN from the clipboard
  "console.anthropic.com": null, // where to get a key
  "photo2pgn.hintwise.org": null, // this site
  "photo2pgn.netlify.app": null, // this site's old name, redirected
  "hintwise.org": null, // the footer's "More apps" link (since 12 Dec)
  "studio.hintwise.org": null, // the footer's links
  "pisanorg.github.io": null,
  "upvoteme.hintwise.org": null, // a comment
  "commons.wikimedia.org": null, // the piece images' licence
  "www.w3.org": null, // the SVG namespace
  localhost: null, // development
  x: null, // a base for parsing relative URLs
};

/** The hosts in the app's sources: src, netlify, index.html, public's scripts and netlify.toml. */
function hostsInCode(): Set<string> {
  const files = ["index.html", "netlify.toml", ...readdirSync("public").filter((f) => f.endsWith(".js")).map((f) => `public/${f}`)];
  for (const dir of ["src", "netlify"]) {
    for (const f of readdirSync(dir, { recursive: true }) as string[]) if (/\.(tsx?|mts|m?js|html|svg|txt|json|css)$/.test(f)) files.push(`${dir}/${f}`);
  }
  const hosts = new Set<string>();
  for (const f of files) for (const m of readFileSync(f, "utf8").matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) hosts.add(m[1].toLowerCase());
  return hosts;
}

/** The parties the code makes handle data: its hosts, and three that no host in it names. */
function partiesInCode(): string[] {
  const parties = new Set<string>();
  for (const h of hostsInCode()) {
    expect(Object.keys(HOSTS), `${h}: a new outside host; add it to HOSTS, and to the privacy page if data goes there`).toContain(h);
    if (HOSTS[h]) parties.add(HOSTS[h]);
  }
  const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { dependencies: Record<string, string> };
  // The browser calls Anthropic's API (its SDK's default host) with the visitor's key.
  if (pkg.dependencies["@anthropic-ai/sdk"]) parties.add("Anthropic");
  // Netlify serves the site and runs its functions.
  if (existsSync("netlify.toml") && readdirSync("netlify/functions").length > 0) parties.add("Netlify");
  // Email sign-in goes through the platform's sign-in-link function, which sends the email through
  // Resend (claude-built-apps docs/platform.md, "The link").
  if (readFileSync("src/lib/auth.ts", "utf8").includes("/functions/v1/sign-in-link")) parties.add("Resend");
  return [...parties].sort();
}

/** The names in the privacy page's "Who else handles your data", each item's text before its colon. */
function namedParties(html: string): string[] {
  const start = html.indexOf("<h2>Who else handles your data</h2>");
  const section = html.slice(start, html.indexOf("<h2>", start + 1));
  return [...section.matchAll(/<li>([^:<]+):/g)].map((m) => m[1].trim()).sort();
}

describe("legal pages", () => {
  for (const slug of PAGES) {
    it(`${slug}: the HintWise footer once, unchanged, and links to the other pages`, () => {
      const html = read(slug);
      const open = "<site-footer data-site-footer>";
      expect(html.split(open)).toHaveLength(2);
      const start = html.indexOf(open);
      const markup = html.slice(start, html.indexOf("</site-footer>", start) + "</site-footer>".length);
      expect(createHash("sha256").update(markup).digest("hex")).toBe(FOOTER_SHA);
      expect(faviconSvg(html)).toBe(logoSvg());
      expect(faviconHref(html)).not.toMatch(/[\s<>#]/);
      expect(text(html)).toContain("HintWise");
      for (const other of PAGES.filter((p) => p !== slug)) expect(html).toContain(`href="/${other}.html"`);
    });
  }

  it("terms: the seller, Paddle as Merchant of Record, the prices and the free amounts", () => {
    const t = text(read("terms"));
    expect(t).toContain("provided by HintWise");
    expect(t).toContain("laws of the State of California, USA"); // owner, 13 Nov
    expect(t).toContain("Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders.");
    for (const p of CREDIT_PACKS) {
      expect(t).toContain(`${p.credits} credits`);
      expect(t).toContain(`US$${p.priceUsd}`);
      expect(packLabel(p)).toBe(`${p.credits} credits for US$${p.priceUsd}`);
    }
    expect(t).toContain(`${FREE_PER_DAY} free readings a day and ${FREE_PER_WEEK} a week`);
  });

  it("refunds: the window from credits.ts", () => {
    const t = text(read("refunds"));
    expect(t).toContain(`Within ${REFUND_DAYS} days`);
    expect(t).toContain(`After ${REFUND_DAYS} days`);
  });

  it("privacy: every party that handles data, and how to reach us", () => {
    const html = read("privacy");
    const t = text(html);
    // The list names exactly the parties the code makes handle data (derived above).
    expect(namedParties(html)).toEqual(partiesInCode());
    expect(partiesInCode()).toEqual(["Anthropic", "Chess TD", "Cloudflare", "Lichess", "Netlify", "Paddle", "Resend", "Supabase"]);
    // The owner's words for the two sign-in parties ("7dec06:46 yes all", item 6, option 1;
    // the Cloudflare line as changed by "14dec06:46 yes all", decision 3).
    expect(t).toContain("Cloudflare: carries the traffic to HintWise's sign-in service, and when that service asks for a check, Cloudflare Turnstile checks that a person is asking.");
    expect(t).toContain("Resend: sends the sign-in email.");
    expect(t).toContain("builder@hintwise.org");
    // The admin's list of users (owner, 13 Nov): what is kept, and who sees it.
    expect(t).toContain("when you first and last used it");
    expect(t).toContain("HintWise's admins can see each person's email address, use and credits");
    // The HintWise reader reads public sheets (owner, 13 Nov): photos and readings
    // can wait on the server, and this page must say so while it does.
    const reader = /VITE_FREE_READER = "(local|local-then-gateway)"/.test(readFileSync("netlify.toml", "utf8"));
    expect(reader).toBe(true);
    expect(t).toContain("wait on HintWise's server (Netlify) until Claude reads them");
    expect(t).toContain("at the latest after a day");
  });

  it("are published: /terms, /refunds and /privacy serve them, and the app links to them", () => {
    const toml = readFileSync("netlify.toml", "utf8");
    for (const slug of PAGES) {
      expect(toml).toMatch(new RegExp(`from = "/${slug}"\\s+to = "/${slug}.html"\\s+status = 200`));
      expect(readFileSync("src/App.tsx", "utf8")).toContain(`href="/${slug}"`);
    }
    expect(() => readFileSync("legal/terms.html")).toThrow();
    // The offline page is the app's alone: a visit to these pages is not cached as it.
    expect(readFileSync("public/sw.js", "utf8")).toMatch(/APP_PAGES\.includes\(url\.pathname\)\) event\.respondWith\(networkFirst/);
  });
});
