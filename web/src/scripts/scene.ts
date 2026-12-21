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

/** The opening crawl. It only plays when asked for, and Escape or the Skip button ends it. */
function initCrawl(): () => void {
  const crawl = document.querySelector<HTMLElement>("[data-crawl]");
  if (!crawl) return () => {};
  let timer = 0;
  const stop = () => {
    clearTimeout(timer);
    crawl.hidden = true;
  };
  crawl.querySelector("[data-crawl-skip]")?.addEventListener("click", stop);
  crawl.addEventListener("keydown", (e) => {
    if (e.key === "Escape") stop();
  });
  return () => {
    whoosh();
    crawl.hidden = false;
    crawl.querySelector<HTMLButtonElement>("[data-crawl-skip]")?.focus();
    clearTimeout(timer);
    timer = window.setTimeout(stop, 18500);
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

export function initScene() {
  initControls(initCrawl());
  initParallax();
  initBar();
  initFilter();
  initPower();
}
