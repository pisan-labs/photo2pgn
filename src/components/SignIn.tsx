// The HintWise sign-in from the platform template (src/lib/auth.ts, mountSignIn), at the right of
// the header as the template's own example puts it: "Sign in with Google" and "Email code", whose
// panel holds the email form and then the box for the emailed 6-digit code; signed in, the person,
// whose panel holds "Delete my account", and "Sign out". Mounted once, on arrival, so a sign-in
// link in the address bar is offered as "Finish signing in".
import { useEffect, useRef, useState, type RefObject } from "react";
import type { User } from "@supabase/supabase-js";
import { mountSignIn, onAuth } from "../lib/auth";
import { hasSupabase } from "../lib/supabase";

/** The signed-in user; `onSignedIn` runs when someone signs in. */
export function useUser(onSignedIn?: () => void): { user: User | null; available: boolean } {
  const available = hasSupabase();
  const [user, setUser] = useState<User | null>(null);
  const signedIn = useRef(onSignedIn);
  useEffect(() => {
    signedIn.current = onSignedIn;
  });
  useEffect(() => {
    if (!available) return;
    let had = false;
    return onAuth((u) => {
      setUser(u);
      if (u && !had) signedIn.current?.();
      had = Boolean(u);
    });
  }, [available]);
  return { user, available };
}

/** The sign-in controls, for the right of the header; nothing without Supabase (the preview). */
export function SignInControls({ controls }: { controls: RefObject<HTMLDivElement | null> }) {
  // One mount for the element's life. React's StrictMode (development) runs this effect, its
  // cleanup and the effect again at once: a second mountSignIn would find the sign-in link already
  // taken out of the address bar and draw over the first one's "Finish signing in". So the
  // cleanup waits a tick, and a run in between keeps the first mount.
  const mounted = useRef<{ el: HTMLElement; stop: () => void; timer?: ReturnType<typeof setTimeout> } | null>(null);
  useEffect(() => {
    const el = controls.current;
    if (!hasSupabase() || !el) return;
    const kept = mounted.current;
    if (kept && kept.el === el) clearTimeout(kept.timer);
    else mounted.current = { el, stop: mountSignIn(el) };
    const mine = mounted.current!;
    return () => {
      mine.timer = setTimeout(() => {
        if (mounted.current === mine) mounted.current = null;
        mine.stop();
      }, 0);
    };
  }, [controls]);
  if (!hasSupabase()) return null;
  return <div ref={controls} className="signin-bar" role="region" aria-label="Account" />;
}

const FIELD = '.hw-signin-panel input[type="email"], .hw-signin-panel input.hw-signin-code-input';

/** Opens the "Email code" panel with its field focused, or focuses the field of an open one. False before the bar is drawn. */
function openNow(controls: HTMLElement): boolean {
  const toggle = controls.querySelector<HTMLButtonElement>(".hw-signin-magic");
  if (!toggle) return false;
  if (toggle.getAttribute("aria-expanded") === "true") controls.querySelector<HTMLInputElement>(FIELD)?.focus();
  else toggle.click(); // the bar's own button: it opens the panel and focuses the field
  return true;
}

/**
 * Opens the "Email code" panel of the sign-in controls, its field focused, as its own button does:
 * for the "Sign in by email" buttons elsewhere on the page. Google's button stays beside it in the
 * bar.
 *
 * It opens in the click that asked, so a phone shows its keyboard for the field (iOS Safari does
 * not for a focus made later), and stops that click there: on the document, the panel's
 * click-away listener (src/lib/auth.ts, mountSignIn) would take it for a click outside the
 * controls and close the panel again. Before the bar is drawn (the session is still being read),
 * it opens the panel as soon as the bar appears, for up to `waitMs`.
 */
export function openEmailCode(controls: HTMLElement | null, click?: { stopPropagation(): void }, waitMs = 10_000): void {
  if (!controls) return;
  click?.stopPropagation();
  if (openNow(controls)) return;
  const observer = new MutationObserver(() => {
    // Signed in meanwhile: nothing to open.
    if (openNow(controls) || controls.querySelector(".hw-signin-person")) stop();
  });
  const timer = setTimeout(() => stop(), waitMs);
  function stop() {
    observer.disconnect();
    clearTimeout(timer);
  }
  observer.observe(controls, { childList: true });
}
