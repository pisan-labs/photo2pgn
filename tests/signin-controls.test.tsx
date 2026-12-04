// @vitest-environment jsdom
// The sign-in controls at the right of the header (src/components/SignIn.tsx): mounted once with
// the template's mountSignIn when Supabase is configured (once under StrictMode too), nothing in
// the preview, and the page's "Sign in by email" buttons opening the "Email code" panel. Those are
// clicked for real, through a React root, so each click goes on to the document, where the
// template's click-away listener would close a panel the click left open. A fake auth client; no
// network.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createRef, StrictMode, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { Session } from "@supabase/supabase-js";
import { CODE_ASKED_KEY, mountSignIn, type AuthClient, type SignInOptions } from "../src/lib/auth";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const env = vi.hoisted(() => ({ live: true, unmount: vi.fn(), mounted: [] as HTMLElement[] }));

vi.mock("../src/lib/supabase", async (original) => ({
  ...(await original<typeof import("../src/lib/supabase")>()),
  hasSupabase: () => env.live,
}));

vi.mock("../src/lib/auth", async (original) => {
  const real = await original<typeof import("../src/lib/auth")>();
  return {
    ...real,
    mountSignIn: vi.fn((el: HTMLElement) => {
      env.mounted.push(el);
      return env.unmount;
    }),
  };
});

const { openEmailCode, SignInControls } = await import("../src/components/SignIn");
const realMount = (await vi.importActual<typeof import("../src/lib/auth")>("../src/lib/auth")).mountSignIn;

/** The part of supabase-js the panel uses, with no change after the first answer. */
function fakeClient(session: Session | null = null): AuthClient {
  return {
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
      signInWithOAuth: async () => ({ data: {}, error: null }),
      signOut: async () => ({ error: null }),
      verifyOtp: async () => ({ data: {}, error: null }),
    },
  } as unknown as AuthClient;
}

/** A Storage-like map. */
function store(initial: Record<string, string> = {}) {
  const m = new Map(Object.entries(initial));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

const flush = () => act(async () => new Promise<void>((r) => setTimeout(r, 0)));

let roots: Root[] = [];

beforeEach(() => {
  env.live = true;
  env.unmount.mockClear();
  env.mounted.length = 0;
  vi.mocked(mountSignIn).mockClear();
});

afterEach(() => {
  for (const r of roots) act(() => r.unmount());
  roots = [];
  document.body.innerHTML = "";
  document.head.innerHTML = "";
  localStorage.clear();
});

function render(node: ReactNode): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(node));
  return host;
}

describe("SignInControls", () => {
  it("mounts the template's sign-in once in a labelled region, and unmounts it with the page", async () => {
    const controls = createRef<HTMLDivElement>();
    const host = render(<SignInControls controls={controls} />);
    const region = host.querySelector('[role="region"]');
    expect(region).not.toBeNull();
    expect(region!.getAttribute("aria-label")).toBe("Account");
    expect(region!.className).toContain("signin-bar");
    expect(controls.current).toBe(region);
    expect(mountSignIn).toHaveBeenCalledTimes(1);
    expect(env.mounted).toEqual([region]);
    act(() => roots.pop()!.unmount());
    expect(env.unmount).not.toHaveBeenCalled(); // a tick later, in case React mounts it again at once
    await flush();
    expect(env.unmount).toHaveBeenCalledTimes(1);
  });

  it("mounts once under StrictMode, which runs the effect twice, so a sign-in link's offer is not drawn over", async () => {
    const controls = createRef<HTMLDivElement>();
    render(
      <StrictMode>
        <SignInControls controls={controls} />
      </StrictMode>,
    );
    await flush();
    expect(mountSignIn).toHaveBeenCalledTimes(1);
    expect(env.unmount).not.toHaveBeenCalled();
    act(() => roots.pop()!.unmount());
    await flush();
    expect(env.unmount).toHaveBeenCalledTimes(1);
  });

  it("draws nothing and mounts nothing without Supabase (the preview)", () => {
    env.live = false;
    const controls = createRef<HTMLDivElement>();
    const host = render(<SignInControls controls={controls} />);
    expect(host.innerHTML).toBe("");
    expect(controls.current).toBeNull();
    expect(mountSignIn).not.toHaveBeenCalled();
  });
});

describe("openEmailCode, from a real click", () => {
  /** The real template controls, signed out, on a fake client. */
  function controls(opts: Partial<SignInOptions> = {}): HTMLElement {
    const el = document.createElement("div");
    document.body.prepend(el);
    realMount(el, { client: fakeClient(), redirectTo: "https://photo2pgn.hintwise.org/", profileClient: false, completeFromUrl: false, storage: null, ...opts });
    return el;
  }

  /** The step's "Sign in by email" button in a React tree, as UploadPanel renders it. */
  function asker(el: HTMLElement, waitMs?: number): HTMLButtonElement {
    const host = render(
      <button type="button" onClick={(e) => openEmailCode(el, e, waitMs)}>
        Sign in by email
      </button>,
    );
    return host.querySelector("button")!;
  }

  const panelOf = (el: HTMLElement) => el.querySelector<HTMLElement>(".hw-signin-panel")!;
  const toggleOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>(".hw-signin-magic")!;
  const emailOf = (el: HTMLElement) => el.querySelector<HTMLInputElement>('input[type="email"]');

  it("opens the closed panel in the same click, focuses the email field, and the click does not close it", async () => {
    const el = controls();
    await flush();
    const ask = asker(el);
    const seen = vi.fn((e: Event) => e.target);
    document.addEventListener("click", seen);
    expect(panelOf(el).hidden).toBe(true);
    act(() => ask.click());
    expect(panelOf(el).hidden).toBe(false); // at once: a phone shows its keyboard
    expect(document.activeElement).toBe(emailOf(el));
    await flush();
    expect(panelOf(el).hidden).toBe(false);
    expect(toggleOf(el).getAttribute("aria-expanded")).toBe("true");
    // The asking click stops before the document; only the bar's own button's click (inside the controls) reaches it.
    expect(seen.mock.results.map((r) => r.value)).toEqual([toggleOf(el)]);
    document.removeEventListener("click", seen);
  });

  it("keeps a panel that opened on its own (a code waiting after a reload) open, and focuses its field", async () => {
    const el = controls({ storage: store({ [CODE_ASKED_KEY]: String(Date.now()) }) });
    await flush();
    expect(panelOf(el).hidden).toBe(false); // the template opens it, without the focus
    expect(document.activeElement).toBe(document.body);
    const ask = asker(el);
    act(() => ask.click());
    await flush();
    expect(panelOf(el).hidden).toBe(false);
    expect(toggleOf(el).getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(emailOf(el));
    // Pressed again: still open.
    act(() => ask.click());
    await flush();
    expect(panelOf(el).hidden).toBe(false);
  });

  it("keeps a panel open for a sign-in link's \"Finish signing in\", and focuses the email field", async () => {
    const win = { location: { href: "https://photo2pgn.hintwise.org/?token_hash=h&type=email&email_hint=a***@example.com" }, history: { state: null, replaceState: vi.fn() } };
    const el = controls({ completeFromUrl: true, window: win });
    await flush();
    await flush();
    expect(el.querySelector(".hw-signin-finish")).not.toBeNull();
    expect(panelOf(el).hidden).toBe(false);
    const ask1 = asker(el);
    act(() => ask1.click());
    await flush();
    expect(panelOf(el).hidden).toBe(false);
    expect(el.querySelector(".hw-signin-finish")).not.toBeNull();
    expect(document.activeElement).toBe(emailOf(el));
  });

  it("focuses the code box when the panel is open on the code step", async () => {
    const el = controls({ sendLink: async () => ({ status: "sent", withCode: true }) });
    await flush();
    toggleOf(el).click();
    emailOf(el)!.value = "ann@example.com";
    el.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
    await flush();
    const code = el.querySelector<HTMLInputElement>("input.hw-signin-code-input")!;
    expect(code).not.toBeNull();
    document.body.focus();
    (document.activeElement as HTMLElement | null)?.blur();
    const ask2 = asker(el);
    act(() => ask2.click());
    await flush();
    expect(panelOf(el).hidden).toBe(false);
    expect(document.activeElement).toBe(code);
  });

  it("before the bar is drawn, opens the panel as soon as it is", async () => {
    const el = document.createElement("div");
    document.body.prepend(el);
    const ask3 = asker(el);
    act(() => ask3.click());
    expect(el.children).toHaveLength(0);
    realMount(el, { client: fakeClient(), redirectTo: "https://photo2pgn.hintwise.org/", profileClient: false, completeFromUrl: false, storage: null });
    await flush();
    expect(panelOf(el).hidden).toBe(false);
    expect(document.activeElement).toBe(emailOf(el));
  });

  it("stops waiting when someone is signed in, or after the wait", async () => {
    const signedIn = document.createElement("div");
    document.body.prepend(signedIn);
    const ask4 = asker(signedIn);
    act(() => ask4.click());
    signedIn.innerHTML = '<button class="hw-signin-person">Signed in as ann@example.com</button>';
    await flush();
    // Signed out again later: the old click opens nothing.
    signedIn.innerHTML = '<button class="hw-signin-magic" aria-expanded="false"></button>';
    const late = vi.fn();
    signedIn.querySelector("button")!.addEventListener("click", late);
    await flush();
    expect(late).not.toHaveBeenCalled();

    const slow = document.createElement("div");
    document.body.prepend(slow);
    const ask5 = asker(slow, 0);
    act(() => ask5.click());
    await flush();
    realMount(slow, { client: fakeClient(), redirectTo: "https://photo2pgn.hintwise.org/", profileClient: false, completeFromUrl: false, storage: null });
    await flush();
    expect(panelOf(slow).hidden).toBe(true);
  });

  it("does nothing without the controls", () => {
    expect(() => openEmailCode(null, { stopPropagation: vi.fn() })).not.toThrow();
  });
});
