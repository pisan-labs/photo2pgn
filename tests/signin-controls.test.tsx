// @vitest-environment jsdom
// The sign-in controls at the right of the header (src/components/SignIn.tsx): mounted once with
// the template's mountSignIn when Supabase is configured, nothing in the preview, and the page's
// other "Sign in" buttons opening the "Email code" panel. A fake auth client; no network.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createRef, type RefObject } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { Session } from "@supabase/supabase-js";
import { mountSignIn, type AuthClient } from "../src/lib/auth";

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

/** The part of supabase-js the panel uses: nobody signed in, and no change. */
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

const flush = () => act(async () => new Promise<void>((r) => setTimeout(r, 0)));

let root: Root | null = null;
let host: HTMLDivElement | null = null;

beforeEach(() => {
  env.live = true;
  env.unmount.mockClear();
  env.mounted.length = 0;
  vi.mocked(mountSignIn).mockClear();
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = null;
  host = null;
  document.body.innerHTML = "";
  document.head.innerHTML = "";
  localStorage.clear();
});

function render(controls: RefObject<HTMLDivElement | null>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root!.render(<SignInControls controls={controls} />));
}

describe("SignInControls", () => {
  it("mounts the template's sign-in once in a labelled region, and unmounts it with the page", () => {
    const controls = createRef<HTMLDivElement>();
    render(controls);
    const region = host!.querySelector('[role="region"]');
    expect(region).not.toBeNull();
    expect(region!.getAttribute("aria-label")).toBe("Account");
    expect(region!.className).toContain("signin-bar");
    expect(controls.current).toBe(region);
    expect(mountSignIn).toHaveBeenCalledTimes(1);
    expect(env.mounted).toEqual([region]);
    act(() => root!.unmount());
    root = null;
    expect(env.unmount).toHaveBeenCalledTimes(1);
  });

  it("draws nothing and mounts nothing without Supabase (the preview)", () => {
    env.live = false;
    const controls = createRef<HTMLDivElement>();
    render(controls);
    expect(host!.innerHTML).toBe("");
    expect(controls.current).toBeNull();
    expect(mountSignIn).not.toHaveBeenCalled();
  });
});

describe("openEmailCode", () => {
  /** The real template controls, signed out, on a fake client. */
  async function liveControls(): Promise<HTMLElement> {
    const el = document.createElement("div");
    document.body.append(el);
    realMount(el, { client: fakeClient(), redirectTo: "https://photo2pgn.hintwise.org/", profileClient: false, completeFromUrl: false, storage: null });
    await flush();
    return el;
  }

  it("opens the Email code panel once the asking click is over, with the email field focused", async () => {
    const el = await liveControls();
    const toggle = el.querySelector<HTMLButtonElement>(".hw-signin-magic")!;
    const panel = el.querySelector<HTMLElement>(".hw-signin-panel")!;
    expect(panel.hidden).toBe(true);

    // A "Sign in" button elsewhere on the page: its click reaches the document after the call.
    const other = document.createElement("button");
    document.body.append(other);
    other.addEventListener("click", () => openEmailCode(el));
    other.click();
    expect(panel.hidden).toBe(true); // not yet: the panel closes on a click outside it
    await flush();
    expect(panel.hidden).toBe(false);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(el.querySelector('input[type="email"]'));
  });

  it("only focuses the field when the panel is already open, and never closes it", async () => {
    const el = await liveControls();
    const toggle = el.querySelector<HTMLButtonElement>(".hw-signin-magic")!;
    toggle.click();
    const later = vi.fn();
    (document.activeElement as HTMLElement | null)?.blur();
    openEmailCode(el, later);
    expect(later).not.toHaveBeenCalled();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(el.querySelector('input[type="email"]'));
  });

  it("does nothing without the controls, or when nobody can sign in from them (signed in)", () => {
    const later = vi.fn();
    openEmailCode(null, later);
    const el = document.createElement("div");
    el.innerHTML = '<button class="hw-signin-person">Signed in as ann@example.com</button>';
    openEmailCode(el, later);
    expect(later).not.toHaveBeenCalled();
  });
});
