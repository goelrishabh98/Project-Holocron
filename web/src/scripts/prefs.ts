// Display choices (theme, accent, low power, sound, droid model). They are kept in
// localStorage so they carry from page to page, and mirrored as classes on #root,
// which is all the stylesheet needs.

export interface Prefs {
  light: boolean;
  sith: boolean;
  lp: boolean;
  sound: boolean;
  persona: string;
}

const KEY = "holocron-prefs";
const root = document.getElementById("root") as HTMLElement;
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const listeners = new Set<() => void>();

function read(): Partial<Prefs> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

export const prefs: Prefs = { light: false, sith: false, lp: false, sound: false, persona: "astro", ...read() };

/** State shared between the page scripts that is not worth saving. */
export const ui = { holoOpen: false };

function apply() {
  root.classList.toggle("light", prefs.light);
  root.classList.toggle("dark", !prefs.light);
  root.classList.toggle("sith", prefs.sith);
  root.classList.toggle("lp", prefs.lp);
}

export function setPrefs(patch: Partial<Prefs>) {
  Object.assign(prefs, patch);
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Private windows may refuse storage; the choice then lasts for this page only.
  }
  apply();
  notify();
}

/** Run fn whenever a preference or shared UI flag changes. */
export function onChange(fn: () => void) {
  listeners.add(fn);
}

export function notify() {
  listeners.forEach((fn) => fn());
}

/** True when motion should stop: the visitor asked the system for less motion, or low-power mode is on. */
export function still(): boolean {
  return motion.matches || prefs.lp;
}

/** The droid has its own lane beside the content from this width up; below it, it sits in the corner. */
export function wide(): boolean {
  return window.innerWidth >= 1160;
}

motion.addEventListener?.("change", notify);
apply();
