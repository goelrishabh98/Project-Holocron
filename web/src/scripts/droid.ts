// The droid companion: it watches the pointer, flies to whatever is hovered,
// comments on it, and reacts to being poked. All motion is CSS; this script only
// sets classes and custom properties.
import { prefs, setPrefs, still, wide, onChange } from "./prefs";
import { onPointer, lastPointer } from "./pointer";
import { chirp } from "./sound";

interface Persona {
  id: string;
  label: string;
  idle: string;
  /** Lead-in before a comment about something on the page. */
  pre: string;
  poke: string[];
}

const PERSONAS: Persona[] = [
  {
    id: "astro",
    label: "Astromech",
    idle: "Bweep-boop! Translation: point at anything and I will fly over.",
    pre: "Dwee-oo! Translation: ",
    poke: ["WAAAH! Translation: watch the dome.", "Bzzt! Translation: that tickles.", "Wheee-oo! Translation: again, again."],
  },
  {
    id: "protocol",
    label: "Protocol",
    idle: "Oh my. Hello. I am fluent in four programming languages and one form of small talk.",
    pre: "If I may: ",
    poke: ["How rude. I have only just been polished.", "Oh! I do wish you would warn me first.", "I shall be filing a complaint with the maker."],
  },
  {
    id: "probe",
    label: "Probe",
    idle: "Probe unit hovering. Tracking cursor.",
    pre: "Transmitting: ",
    poke: ["Contact detected. Logging the incident.", "Proximity alert. Recalibrating.", "Unidentified poke. Report filed."],
  },
];

// What the droid says when left alone, after its opening line.
const HINTS = [
  "the switch up top changes the accent colour.",
  "poke me. I can take it.",
  "point at anything and I will fly over.",
  "the lightning button saves power.",
];
const HOME_HINTS = ["drag the cube to spin it.", "click a face of the cube to open that section."];

// Where the head looks, in turn, when nobody is moving the pointer: [yaw, pitch] in degrees.
const GAZE = [[-38, 6], [-8, -3], [-50, 12], [16, 2], [-30, -8], [-46, 4], [0, 0], [-24, 10]];

/** A line about the page (gets the persona's lead-in) or a line said as is. */
type Note = { quip: string } | string | null;

const lane = document.querySelector<HTMLElement>("[data-lane]");
const $ = <T extends HTMLElement>(sel: string) => lane?.querySelector<T>(sel) ?? null;
const fly = $("[data-fly]");
const lagEl = $("[data-lag]");
const sayBox = $("[data-say-box]");
const sayText = $("[data-say-text]");
const scanner = $("[data-scanner]");
const hop = $("[data-hop]");
const leanEl = $("[data-lean]");
const label = $("[data-persona-label]");
const rigs = lane ? [...lane.querySelectorAll<HTMLElement>(".rig")] : [];
const hints = document.querySelector("[data-holo]") ? [...HOME_HINTS, ...HINTS] : HINTS;

const s = {
  dy: 0,
  dt: 1,
  lag: 0,
  ang: 0,
  scan: false,
  flying: false,
  lean: 0,
  yaw: -28,
  pitch: 4,
  note: null as Note,
  talk: 0,
  spinK: 0,
  hopK: 0,
  pokes: 0,
  idleLine: 0,
  idleK: 0,
  scrolled: false,
  lit: false,
};
let gazeHold = 0;
let homeT = 0;
let flyT = 0;
let lagT = 0;

const persona = () => PERSONAS.find((p) => p.id === prefs.persona) ?? PERSONAS[0];
const px = (v: number) => `${v.toFixed(1)}px`;
const deg = (v: number) => `${v.toFixed(1)}deg`;

function render() {
  if (!lane || !fly || !lagEl || !sayBox || !sayText || !scanner || !hop || !leanEl || !label) return;
  const p = persona();
  let say = s.idleLine ? p.pre + hints[(s.idleLine - 1) % hints.length] : p.idle;
  if (prefs.lp) say = "Low-power mode. Standing by to save energy.";
  if (s.note) say = typeof s.note === "string" ? s.note : p.pre + s.note.quip;
  const sayK = s.talk + s.idleLine;

  lane.classList.toggle("scan", s.scan);
  lane.dataset.persona = p.id;
  fly.style.transform = `translateY(${px(s.dy)})`;
  fly.style.transitionDuration = `${s.dt.toFixed(2)}s`;
  lagEl.style.transform = `translateY(${px(s.lag)})`;
  scanner.style.transform = `rotate(${deg(s.ang)})`;
  if (sayText.textContent !== say) sayText.textContent = say;
  sayBox.className = `say${s.note ? " on" : s.scrolled ? "" : " idle"}${sayK % 2 ? " sayA" : " sayB"}`;
  hop.className = `hop${s.hopK ? (s.hopK % 2 ? " hopA" : " hopB") : ""}`;
  leanEl.style.setProperty("--lean", deg(still() ? 0 : s.lean));
  label.textContent = p.label;
  const cls =
    (s.lit && !s.scan ? " lit" : "") +
    (s.flying ? " flying" : "") +
    (s.spinK ? (s.spinK % 2 ? " spinA" : " spinB") : "") +
    (sayK ? (sayK % 2 ? " talkA" : " talkB") : "");
  for (const rig of rigs) {
    const id = [...rig.classList].find((c) => c.startsWith("p-")) ?? "";
    rig.className = `rig ${id}${cls}`;
    rig.style.setProperty("--yaw", deg(s.yaw));
    rig.style.setProperty("--pitch", deg(s.pitch));
    // The body follows the head more slowly.
    rig.style.setProperty("--byaw", deg(s.yaw * 0.4));
  }
}

function set(patch: Partial<typeof s>) {
  Object.assign(s, patch);
  render();
}

/** A flight leans the droid into the move and opens up the thruster until it arrives. */
function takeOff(patch: Partial<typeof s>, dir: number) {
  patch.flying = true;
  patch.lean = dir * 8;
  clearTimeout(flyT);
  flyT = window.setTimeout(() => set({ flying: false, lean: 0 }), (patch.dt ?? 1) * 800);
}

export function goHome() {
  const patch: Partial<typeof s> = { note: null, dy: 0, dt: 1.1, scan: false };
  if (Math.abs(s.dy) > 24 && !still()) takeOff(patch, s.dy > 0 ? -1 : 1);
  set(patch);
}

/** Say a line without moving. It clears itself after a few seconds unless `stay` is set. */
export function say(note: Note, stay = false) {
  clearTimeout(homeT);
  set({ note, talk: s.talk + 1 });
  if (!stay) homeT = window.setTimeout(goHome, 4200);
}

/** Fly level with an element, point the scanner at it, and comment on it. */
function visit(el: HTMLElement, quip: string) {
  clearTimeout(homeT);
  const patch: Partial<typeof s> = { note: { quip }, talk: s.talk + 1 };
  if (lane && wide() && !still()) {
    const r = el.getBoundingClientRect();
    const L = lane.getBoundingClientRect();
    const home = L.top + 50;
    const aim = r.top + Math.min(r.height / 2, 44);
    // Stay inside the window: under the header, above the bottom edge.
    const at = Math.max(250, Math.min(window.innerHeight - 170, aim));
    const dy = at - home;
    patch.dy = dy;
    patch.dt = Math.max(0.55, Math.min(1.6, 0.45 + Math.abs(dy - s.dy) / 1200));
    patch.ang = (Math.atan2(-(aim - at), -(r.right - (L.left + L.width / 2))) * 180) / Math.PI;
    patch.scan = true;
    if (Math.abs(dy - s.dy) > 24) takeOff(patch, dy > s.dy ? 1 : -1);
  }
  set(patch);
  if (!wide()) homeT = window.setTimeout(goHome, 4200);
}

function leave() {
  clearTimeout(homeT);
  homeT = window.setTimeout(goHome, 1400);
}

/** Turn the head to a fixed direction for a while, for example to watch the hologram open. */
export function lookAt(yaw: number, pitch: number, holdMs: number) {
  gazeHold = Date.now() + holdMs;
  clearTimeout(flyT);
  set({ yaw, pitch, dy: 0, scan: false, flying: false, lean: 0 });
}

/** The hologram lights the droid from the side while it is open. */
export function setLit(lit: boolean) {
  set({ lit });
}

export function initDroid() {
  if (!lane) return;

  onPointer((p) => {
    if (Date.now() < gazeHold) return;
    const L = lane.getBoundingClientRect();
    const dx = p.x - (L.left + L.width / 2);
    const dy = p.y - (L.top + 50 + (wide() ? s.dy : 0));
    set({ yaw: 52 * Math.tanh(dx / 380), pitch: -22 * Math.tanh(dy / 320) });
  });

  // Anything on the page with a data-say attribute gets a visit and a comment.
  let current: HTMLElement | null = null;
  const enter = (e: Event) => {
    const t = (e.target as Element | null)?.closest?.<HTMLElement>("[data-say]") ?? null;
    if (!t || t === current) return;
    current = t;
    visit(t, t.dataset.say ?? "");
  };
  const exit = (e: Event) => {
    if (!current) return;
    const to = (e as PointerEvent | FocusEvent).relatedTarget as Node | null;
    if (to && current.contains(to)) return;
    current = null;
    leave();
  };
  document.addEventListener("pointerover", enter);
  document.addEventListener("focusin", enter);
  document.addEventListener("pointerout", exit);
  document.addEventListener("focusout", exit);

  lane.querySelector("[data-droid]")?.addEventListener("click", () => {
    chirp();
    clearTimeout(homeT);
    const p = persona();
    set({ pokes: s.pokes + 1, spinK: s.spinK + 1, hopK: s.hopK + 1, note: p.poke[s.pokes % p.poke.length], talk: s.talk + 1 });
    homeT = window.setTimeout(goHome, 3200);
  });

  lane.querySelector("[data-swap]")?.addEventListener("click", () => {
    const ids = PERSONAS.map((p) => p.id);
    clearTimeout(homeT);
    Object.assign(s, { note: null, idleLine: 0, spinK: s.spinK + 1, talk: s.talk + 1 });
    setPrefs({ persona: ids[(ids.indexOf(persona().id) + 1) % ids.length] });
    chirp();
  });

  // Left alone, the droid looks around and now and then says what else there is to try.
  window.setInterval(() => {
    if (still() || document.hidden) return;
    const now = Date.now();
    if (now - lastPointer < 3500 || now < gazeHold || s.scan) return;
    const k = ++s.idleK;
    const g = GAZE[k % GAZE.length];
    const patch: Partial<typeof s> = { yaw: g[0], pitch: g[1], lean: s.flying ? s.lean : ((k % 3) - 1) * 3 };
    if (k % 4 === 0 && !s.note && !s.scrolled) patch.idleLine = s.idleLine + 1;
    set(patch);
  }, 2400);

  // While the page scrolls the droid trails it a little, then springs back.
  let lastY = window.scrollY;
  let lastScroll = 0;
  let tail = 0;
  const onScroll = () => {
    const now = Date.now();
    clearTimeout(tail);
    if (now - lastScroll < 140) {
      tail = window.setTimeout(onScroll, 150);
      return;
    }
    lastScroll = now;
    const y = window.scrollY;
    const delta = y - lastY;
    lastY = y;
    const patch: Partial<typeof s> = {};
    if (wide() && !still()) {
      const lag = Math.max(-30, Math.min(30, -delta * 0.3));
      if (Math.abs(lag) > 2) {
        patch.lag = lag;
        clearTimeout(lagT);
        lagT = window.setTimeout(() => set({ lag: 0 }), 170);
      }
    }
    const scrolled = y > 160;
    if (scrolled !== s.scrolled) patch.scrolled = scrolled;
    if (Object.keys(patch).length) set(patch);
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  onChange(() => {
    // Low-power mode parks the droid where it started.
    if (still()) Object.assign(s, { dy: 0, scan: false, flying: false, lean: 0, lag: 0 });
    render();
  });

  render();

  // A page can open with a line of its own, set on <main data-greet="...">.
  const greet = document.querySelector<HTMLElement>("[data-greet]")?.dataset.greet;
  if (greet) window.setTimeout(() => say({ quip: greet }), 700);
}
