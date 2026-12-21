// Everything around the content: the header controls, the backdrop that shifts
// with the pointer, the project tag filter, the intro and the power readout.
import { prefs, setPrefs, still, ui, onChange } from "./prefs";
import { onPointer } from "./pointer";
import { blip, hum, whoosh } from "./sound";

const all = <T extends Element>(sel: string) => [...document.querySelectorAll<T>(sel)];

/** Header and footer buttons: accent, theme, low power, sound, intro. */
function initControls(playIntro: () => void) {
  const actions: Record<string, () => void> = {
    accent: () => {
      hum();
      setPrefs({ sith: !prefs.sith });
    },
    theme: () => {
      blip(520);
      setPrefs({ light: !prefs.light });
    },
    lp: () => {
      blip(330);
      setPrefs({ lp: !prefs.lp });
    },
    sound: () => {
      const on = !prefs.sound;
      if (on) blip(880, true);
      setPrefs({ sound: on });
    },
    intro: playIntro,
  };
  all<HTMLButtonElement>("[data-act]").forEach((b) => b.addEventListener("click", () => actions[b.dataset.act ?? ""]?.()));

  const label = (b: HTMLElement, text: string) => {
    if (b.hasAttribute("data-tip")) b.setAttribute("data-tip", text);
    if (b.hasAttribute("data-sound-label")) b.textContent = text;
  };
  const render = () => {
    all<HTMLButtonElement>("[data-act]").forEach((b) => {
      switch (b.dataset.act) {
        case "accent":
          b.setAttribute("aria-pressed", String(prefs.sith));
          break;
        case "theme": {
          const tip = prefs.light ? "Dark theme" : "Light theme";
          b.setAttribute("data-tip", tip);
          b.setAttribute("aria-label", tip);
          break;
        }
        case "lp":
          b.setAttribute("aria-pressed", String(prefs.lp));
          b.classList.toggle("on", prefs.lp);
          label(b, prefs.lp ? "Low power: on" : "Low power: off");
          break;
        case "sound":
          b.setAttribute("aria-pressed", String(prefs.sound));
          b.classList.toggle("on", prefs.sound);
          label(b, prefs.sound ? "Sound: on" : "Sound: off");
          break;
      }
    });
    all<HTMLElement>("[data-accent-label]").forEach((el) => (el.textContent = prefs.sith ? "Accent: red" : "Accent: blue"));
  };
  onChange(render);
  render();
}

/** Layers marked data-par="x,y" slide against the pointer by up to that many pixels; the light follows it. */
function initParallax() {
  const layers = all<HTMLElement>("[data-par]").map((el) => {
    const [ax, ay] = (el.dataset.par ?? "0,0").split(",").map(Number);
    return { el, ax, ay };
  });
  const lum = document.querySelector<HTMLElement>("[data-lum]");
  const root = document.getElementById("root") as HTMLElement;
  onPointer((p) => {
    for (const l of layers) l.el.style.transform = `translate(${((0.5 - p.fx) * l.ax).toFixed(1)}px, ${((0.5 - p.fy) * l.ay).toFixed(1)}px)`;
    if (lum) {
      const r = root.getBoundingClientRect();
      lum.style.transform = `translate(${(p.x - r.left).toFixed(1)}px, ${(p.y - r.top).toFixed(1)}px)`;
    }
  });
  onChange(() => {
    if (still()) for (const l of layers) l.el.style.transform = "";
  });
}

/** On the home page the name slides into the header once the title has scrolled away. */
function initBar() {
  const bar = document.querySelector<HTMLElement>("[data-bar]");
  if (!bar) return;
  const update = () => bar.classList.toggle("docked", window.scrollY > 160);
  window.addEventListener("scroll", update, { passive: true });
  update();
}

/** Tag chips on the Projects page dim every card that does not carry the chosen tag. */
function initFilter() {
  const scope = document.querySelector<HTMLElement>("[data-filter]");
  if (!scope) return;
  const chips = [...scope.querySelectorAll<HTMLButtonElement>("[data-tag]")];
  const cards = [...scope.querySelectorAll<HTMLElement>(".fl")];
  const note = scope.querySelector<HTMLElement>("[data-sh-note]");
  let tag = "";
  const render = () => {
    let hits = 0;
    for (const c of cards) {
      const off = tag !== "" && !(c.dataset.tags ?? "").split("|").includes(tag);
      if (!off) hits++;
      c.classList.toggle("off", off);
      const link = c.querySelector<HTMLAnchorElement>("a.card");
      if (link) {
        // A dimmed card stays in the layout but leaves the tab order.
        if (off) {
          link.setAttribute("tabindex", "-1");
          link.setAttribute("aria-hidden", "true");
        } else {
          link.removeAttribute("tabindex");
          link.removeAttribute("aria-hidden");
        }
      }
    }
    for (const chip of chips) {
      const on = (chip.dataset.tag ?? "") === tag;
      chip.classList.toggle("on", on);
      chip.setAttribute("aria-pressed", String(on));
    }
    if (note) note.textContent = `showing ${hits} of ${cards.length}`;
  };
  for (const chip of chips) {
    chip.addEventListener("click", () => {
      const t = chip.dataset.tag ?? "";
      blip(t ? 620 : 500);
      tag = t === tag ? "" : t;
      render();
    });
  }
}

/**
 * The opening crawl. The text scrolls at a pace set by the screen, so each line
 * stays readable for about the same time on a phone and on a monitor: roughly
 * ten seconds in all. A click or tap anywhere, or any key, ends it early.
 */
function initCrawl(): () => void {
  const crawl = document.querySelector<HTMLElement>("[data-crawl]");
  const roll = crawl?.querySelector<HTMLElement>("[data-crawl-roll]");
  if (!crawl || !roll) return () => {};
  const LEAD = 1.2; // seconds before the text starts moving; matches the stylesheet
  let timer = 0;
  let fade = 0;
  let before: HTMLElement | null = null;

  const hide = () => {
    crawl.hidden = true;
    crawl.classList.remove("closing");
    // Hand the keyboard back to whatever had it before the intro took over.
    if (before && before !== document.body && document.contains(before)) before.focus({ preventScroll: true });
    before = null;
  };
  const stop = () => {
    clearTimeout(timer);
    if (crawl.hidden || crawl.classList.contains("closing")) return;
    if (still()) {
      hide();
      return;
    }
    crawl.classList.add("closing");
    fade = window.setTimeout(hide, 420);
  };

  crawl.addEventListener("click", stop);
  document.addEventListener("keydown", (e) => {
    // A modifier on its own is usually the start of a shortcut, not a wish to skip.
    if (crawl.hidden || ["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
    stop();
  });

  return () => {
    whoosh();
    clearTimeout(fade);
    clearTimeout(timer);
    crawl.classList.remove("closing");
    if (crawl.hidden) before = document.activeElement as HTMLElement | null;
    crawl.hidden = false;
    // The text travels the height of the screen plus its own height, so a taller
    // block (a narrow phone wraps it into more lines) gets proportionally longer.
    const screen = crawl.clientHeight || window.innerHeight || 800;
    const seconds = Math.max(6, Math.min(13, 6.2 * (0.92 + roll.offsetHeight / screen)));
    crawl.style.setProperty("--roll", `${seconds.toFixed(2)}s`);
    crawl.querySelector<HTMLButtonElement>("[data-crawl-skip]")?.focus({ preventScroll: true });
    timer = window.setTimeout(stop, still() ? 10000 : (LEAD + seconds) * 1000);
  };
}

/** The footer's power bar: a made-up budget that grows with what the page is running. */
function initPower() {
  const fill = document.querySelector<HTMLElement>("[data-power-fill]");
  const text = document.querySelector<HTMLElement>("[data-power-text]");
  const loads = document.querySelector<HTMLElement>("[data-power-loads]");
  const bar = document.querySelector<HTMLElement>("[data-power-bar]");
  if (!fill || !text || !loads) return;
  const render = () => {
    const lp = prefs.lp;
    const motion = lp ? 0 : 30;
    const holo = lp ? 0 : ui.holoOpen ? 44 : 22;
    const droid = lp ? 0 : 18;
    const sound = prefs.sound ? 6 : 0;
    const draw = 12 + motion + holo + droid + sound;
    const line = `Drawing ${draw} µW of a 120 µW harvest budget`;
    fill.style.width = `${Math.round((draw / 120) * 100)}%`;
    text.textContent = line;
    bar?.setAttribute("aria-label", line);
    const parts = ["page 12 µW", `motion ${motion} µW`, `hologram ${holo} µW`, `droid ${droid} µW`, `sound ${sound} µW`];
    [...loads.children].forEach((el, i) => (el.textContent = parts[i] ?? ""));
  };
  onChange(render);
  render();
}

/** The intro plays by itself once: on the first visit to the home page, unless motion is turned down. */
function autoIntro(play: () => void) {
  const KEY = "holocron-intro-seen";
  if (!document.querySelector("[data-holo]") || still()) return;
  try {
    if (localStorage.getItem(KEY)) return;
    localStorage.setItem(KEY, "1");
  } catch {
    // Without storage there is no way to tell a first visit from a later one, so stay quiet.
    return;
  }
  play();
}

export function initScene() {
  const playIntro = initCrawl();
  initControls(playIntro);
  autoIntro(playIntro);
  initParallax();
  initBar();
  initFilter();
  initPower();
}
