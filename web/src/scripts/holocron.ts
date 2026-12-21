// The hologram projector on the home page. Picking an index entry, or a face of
// the cube, turns the cube to that face, opens it up and projects the entry's
// readout above it. The cube can also be dragged to spin it.
import { still, wide, ui, notify, onChange } from "./prefs";
import { onPointer } from "./pointer";
import { blip, chirp, whoosh } from "./sound";
import { goHome, lookAt, say, setLit } from "./droid";

interface Face {
  rx: number;
  ry: number;
  quip: string;
}

const TRANSITION = {
  idle: "3s linear",
  none: "0s",
  glide: "1.4s cubic-bezier(.1,.7,.2,1)",
  snap: "1s cubic-bezier(.3,1,.3,1)",
};

export function initHolocron() {
  const proj = document.querySelector<HTMLElement>("[data-holo]");
  if (!proj) return;
  const faces: Face[] = JSON.parse(proj.dataset.faces ?? "[]");
  const q = <T extends HTMLElement>(sel: string) => proj.querySelector<T>(sel) as T;
  const all = <T extends Element>(sel: string) => [...proj.querySelectorAll<T>(sel)];
  const count = q("[data-holo-count]");
  const tabs = all<HTMLButtonElement>("[data-holo-tab]");
  const stage = q("[data-holo-stage]");
  const readout = q("[data-holo-readout]");
  const panels = all<HTMLElement>("[data-holo-panel]");
  const glyph = q("[data-holo-glyph]");
  const glyphLayers = all<SVGElement>("svg.gl");
  const lift = q("[data-holo-lift]");
  const tilt = q("[data-holo-tilt]");
  const cube = q("[data-holo-cube]");
  const faceEls = all<HTMLButtonElement>("[data-holo-face]");
  const flare = q("[data-holo-flare]");
  const hint = q("[data-holo-hint]");

  const s = {
    sec: null as number | null,
    last: 0,
    rx: -16,
    ry: -28,
    trans: "none" as keyof typeof TRANSITION,
    swap: 0,
    tilting: false,
    ptx: 0,
    pty: 0,
    fx: 0.5,
    fy: 0.3,
  };
  let drag: { x: number; y: number; vx: number; moved: number } | null = null;
  let lastDragMoved = 0;
  let peeking = false;

  const deg = (v: number) => `${v.toFixed(1)}deg`;

  function render() {
    const open = s.sec !== null;
    const shown = s.sec ?? s.last;
    const quiet = still();
    const tilting = s.tilting && open && !quiet;
    proj.className = `proj${open ? " open" : ""}${tilting ? " tilting" : ""}`;
    count.textContent = open ? `${(s.sec as number) + 1} of ${faces.length}` : "Closed";
    tabs.forEach((t, i) => {
      t.classList.toggle("on", s.sec === i);
      t.setAttribute("aria-pressed", String(s.sec === i));
    });
    readout.className = `hp ${s.swap % 2 ? "swA" : "swB"}`;
    readout.style.transform = tilting ? `rotateX(${deg(s.ptx)}) rotateY(${deg(s.pty)})` : "none";
    panels.forEach((p, i) => {
      p.hidden = i !== shown;
    });
    glyph.className = `gflip ${s.swap % 2 ? "gA" : "gB"}`;
    glyphLayers.forEach((g) => g.classList.toggle("off", Number(g.dataset.g) !== shown));
    flare.className = `flare${open ? (s.swap % 2 ? " fA" : " fB") : ""}`;
    // Sealed, the cube leans toward the pointer; open, it holds still so the face stays readable.
    tilt.style.transform = `rotateX(${deg(open || quiet ? 0 : (0.5 - s.fy) * 16)}) rotateY(${deg(open || quiet ? 0 : (s.fx - 0.5) * 22)})`;
    cube.style.transform = `rotateX(${deg(s.rx)}) rotateY(${deg(s.ry)})`;
    cube.style.transition = `transform ${TRANSITION[s.trans]}`;
    faceEls.forEach((f, i) => f.classList.toggle("sel", s.sec === i));
    hint.textContent = open
      ? "Drag the cube to another face, or click the lit face to close it."
      : "Drag to spin. Click a face to open that section.";
    if (ui.holoOpen !== open) {
      ui.holoOpen = open;
      setLit(open);
      notify();
    }
  }

  function set(patch: Partial<typeof s>) {
    Object.assign(s, patch);
    render();
  }

  /** Which face is closest to the front, given how the cube is turned. */
  function nearest(): number {
    const ry = ((s.ry % 360) + 360) % 360;
    if (s.rx <= -48) return 4;
    if (s.rx >= 48) return 5;
    if (ry < 45 || ry >= 315) return 0;
    if (ry < 135) return 3;
    if (ry < 225) return 1;
    return 2;
  }

  /** Where the cube has to turn to show entry i, by the shortest way round from where it is. */
  function facing(i: number): number {
    const f = faces[i];
    const base = f.ry + (f.rx === 0 ? 18 : 0);
    return base + 360 * Math.round((s.ry - base) / 360);
  }

  function close() {
    blip(300);
    set({ sec: null, rx: -16, trans: "snap", tilting: false, ptx: 0, pty: 0 });
    goHome();
  }

  function pick(i: number, fromFace: boolean, keep = false) {
    // A drag that ends over a face is not a click on it.
    if (fromFace && lastDragMoved > 6) return;
    if (s.sec === i && !keep) {
      close();
      return;
    }
    const f = faces[i];
    const fresh = s.sec !== i;
    if (fresh) {
      whoosh();
      chirp();
    }
    peeking = false;
    // The droid turns to watch the hologram come up.
    lookAt(-50, 8, 2600);
    set({ sec: i, last: i, rx: f.rx === 0 ? -12 : f.rx * 0.8, ry: facing(i), trans: "snap", swap: s.swap + (fresh ? 1 : 0) });
    say({ quip: f.quip }, wide());
  }

  tabs.forEach((t, i) => {
    t.addEventListener("click", () => pick(i, false));
    // Pointing at an index entry turns the sealed cube to show that face.
    t.addEventListener("mouseenter", () => {
      if (s.sec !== null || drag || still()) return;
      const f = faces[i];
      peeking = true;
      set({ rx: f.rx === 0 ? -14 : f.rx * 0.72, ry: facing(i), trans: "snap" });
    });
    t.addEventListener("mouseleave", () => {
      if (!peeking) return;
      peeking = false;
      if (s.sec === null) set({ rx: -16, trans: "snap" });
    });
  });
  faceEls.forEach((f, i) => f.addEventListener("click", () => pick(i, true)));
  all<HTMLButtonElement>("[data-holo-close]").forEach((b) => b.addEventListener("click", close));

  // Drag the cube. A drag while it is open settles on the nearest face.
  lift.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY, vx: 0, moved: 0 };
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.vx = dx;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved <= 6) return;
    set({ ry: s.ry + dx * 0.6, rx: Math.max(-85, Math.min(85, s.rx - dy * 0.6)), trans: "none" });
  });
  const release = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    lastDragMoved = d.moved;
    if (d.moved <= 6) return;
    if (s.sec !== null) {
      pick(nearest(), false, true);
      return;
    }
    if (!still()) set({ ry: s.ry + d.vx * 9, trans: "glide" });
  };
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);

  // The readout leans toward the pointer and its layers separate in depth.
  let lastTilt = 0;
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || still() || s.sec === null || drag || window.innerWidth <= 940) return;
    const now = Date.now();
    if (now - lastTilt < 70) return;
    lastTilt = now;
    const r = stage.getBoundingClientRect();
    const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
    const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
    set({ tilting: true, ptx: -ny * 10, pty: nx * 12 });
  });
  stage.addEventListener("pointerleave", () => {
    if (s.tilting) set({ tilting: false, ptx: 0, pty: 0 });
  });

  onPointer((p) => {
    if (s.sec === null) set({ fx: p.fx, fy: p.fy });
  });

  // Sealed and left alone, the cube keeps turning slowly.
  const turn = () => {
    if (drag || peeking || s.sec !== null || still() || document.hidden) return;
    set({ ry: s.ry + 36, trans: "idle" });
  };
  window.setInterval(turn, 3000);
  window.setTimeout(turn, 150);

  onChange(render);
  render();
}
