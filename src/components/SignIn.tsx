// The HintWise sign-in from the platform template (src/lib/auth.ts, mountSignIn), at the right of
// the header as the template's own example puts it: "Sign in with Google" and "Email code", whose
// panel holds the email form and then the box for the emailed 6-digit code; signed in, the person,
// whose panel holds "Delete my account", and "Sign out". Mounted once, so a sign-in link in the
// address bar is finished on arrival.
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
  useEffect(() => {
    if (!hasSupabase() || !controls.current) return;
    return mountSignIn(controls.current);
  }, [controls]);
  if (!hasSupabase()) return null;
  return <div ref={controls} className="signin-bar" role="region" aria-label="Account" />;
}

/**
 * Opens the "Email code" panel of the sign-in controls, its field focused, as its own button does:
 * for the "Sign in" buttons elsewhere on the page. Google's button stays beside it in the bar.
 */
export function openEmailCode(controls: HTMLElement | null, later: (fn: () => void) => void = (fn) => void setTimeout(fn, 0)): void {
  const toggle = controls?.querySelector<HTMLButtonElement>(".hw-signin-magic");
  if (!controls || !toggle) return;
  if (toggle.getAttribute("aria-expanded") === "true") {
    controls.querySelector<HTMLInputElement>('.hw-signin-panel input[type="email"], .hw-signin-panel input.hw-signin-code-input')?.focus();
    return;
  }
  // Once the click that asked for it is over: the panel closes on any click outside the controls.
  later(() => toggle.click());
}
