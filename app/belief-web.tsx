"use client";

import { useEffect, useRef, useState } from "react";

const PX = 3;
const MIN_NODES = 0;
const MAX_NODES = 300;
const ROWS = ".post-list > a, a.project";
// The nav and page content form one solid block the nodes flow around.
const BLOCK = [".side-nav ul", "main"];
const PAD = 18 / PX;

type Node = { x: number; y: number; vx: number; vy: number; core: boolean; act: number; seed: number; fade: number };
type Box = { l: number; t: number; r: number; b: number };
type Edge = "l" | "r" | "t" | "b";

// Improved Perlin noise, roughly [-1, 1].
function makeNoise() {
  const p = new Uint8Array(512);
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number) => a + t * (b - a);
  const grad = (h: number, x: number, y: number, z: number) => {
    h &= 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return (h & 1 ? -u : u) + (h & 2 ? -v : v);
  };
  return (x: number, y: number, z: number) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
    const u = fade(x), v = fade(y), w = fade(z);
    const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
    return lerp(
      lerp(lerp(grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z), u), lerp(grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1), u), lerp(grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1), u), v),
      w,
    );
  };
}

// CSS colour -> [r, g, b]
function rgb(css: string): [number, number, number] {
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}
const pack = ([r, g, b]: number[]) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// Liang–Barsky: does segment (x0,y0)-(x1,y1) touch box?
function crosses(x0: number, y0: number, x1: number, y1: number, r: Box) {
  const dx = x1 - x0, dy = y1 - y0;
  const p = [-dx, dx, -dy, dy], q = [x0 - r.l, r.r - x0, y0 - r.t, r.b - y0];
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; continue; }
    const t = q[i] / p[i];
    if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}

export function BeliefWeb() {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef(0);
  const redraw = useRef<(() => void) | null>(null);
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (count === null) return;
    target.current = count;
    localStorage.setItem("nodes", String(count));
    redraw.current?.();
  }, [count]);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const noise = makeNoise();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, img: ImageData, buf: Uint32Array;
    let BG = 0, INK = 0, MID = 0, LIGHT = 0;
    let paper: number[] = [232, 230, 225], ink: number[] = [27, 27, 25];
    const nodes: Node[] = [];
    // `wall` eases towards the measured block so it sweeps nodes out as it grows
    // (wall and goal are in page coordinates; view is wall in window coordinates)
    let wall: Box | null = null, goal: Box | null = null, view: Box | null = null, slider: Box | null = null;
    // region a shrinking page just uncovered, in page coordinates, plus how many nodes to fade into it
    let vacant: Box | null = null;
    let toPlace = 0;
    let boxes: Box[] = [];
    const mouse = { x: -9999, y: -9999, inside: false, blocked: false };
    let hovered = -1, t = 0, frame = 0, raf = 0, ready = false;

    const palette = () => {
      const s = getComputedStyle(document.documentElement);
      paper = rgb(s.getPropertyValue("--paper").trim());
      ink = rgb(s.getPropertyValue("--ink").trim());
      BG = pack(paper);
      INK = pack(ink);
      MID = pack(mix(paper, ink, 0.5));
      LIGHT = pack(mix(paper, ink, 0.25));
    };
    // fade 0 is invisible (paper), 1 is full ink
    const tone = (amount: number, hot: boolean) => pack(mix(paper, hot ? ink : mix(paper, ink, 0.5), Math.max(0, Math.min(1, amount))));
    const toneLight = (amount: number) => pack(mix(paper, mix(paper, ink, 0.25), Math.max(0, Math.min(1, amount))));
    const addNode = (x: number, y: number, core: boolean, fade = 1) =>
      nodes.push({ x, y, vx: 0, vy: 0, core, act: 0, seed: Math.random() * 100, fade });
    // above the text, and the upper-left beside it, stay empty
    const offLimits = (x: number, y: number) => {
      if (!view) return false;
      if (y < view.t + 36) return true;
      return x < view.r * 0.55 && y < view.t + (view.b - view.t) * 0.62;
    };
    const park = (n: Node) => {
      if (!view) return;
      n.x = view.r + 8 + Math.random() * Math.max(12, W - view.r - 12);
      n.y = view.t + 14 + Math.random() * Math.max(12, H - view.t - 24);
      n.vx = n.vy = 0;
    };
    // mostly to the right of the text, below its top edge, only sometimes underneath it
    const spot = () => {
      for (let i = 0; i < 10; i++) {
        const right = !view || Math.random() < 0.8;
        const x = view && right ? view.r + Math.random() * Math.max(8, W - view.r) : Math.random() * W;
        const y = view ? view.t + 14 + Math.random() * Math.max(12, H - view.t - 20) : Math.random() * H;
        const under = view && y > view.b && x < view.r;
        if (!blocked(x, y) && !offLimits(x, y) && !(under && Math.random() < 0.75)) return [x, y];
      }
      return [view ? view.r + 20 : W * 0.7, view ? (view.t + view.b) / 2 : H * 0.6];
    };
    const resize = () => {
      W = Math.max(1, Math.ceil(innerWidth / PX));
      H = Math.max(1, Math.ceil(innerHeight / PX));
      canvas.width = W;
      canvas.height = H;
      img = ctx.createImageData(W, H);
      buf = new Uint32Array(img.data.buffer);
      if (!ready) {
        ready = true;
        const raw = localStorage.getItem("nodes"), saved = Number(raw);
        const n = raw !== null && saved >= MIN_NODES && saved <= MAX_NODES ? saved : Math.round((W * H) / 1100);
        target.current = n;
        setCount(n);
      }
      sync();
    };
    const sync = () => {
      while (nodes.length < target.current) {
        const [x, y] = spot();
        addNode(x, y, Math.random() < 0.12);
      }
      if (nodes.length > target.current) nodes.length = target.current;
    };
    const toBox = (r: DOMRect, dy = 0): Box => ({ l: r.left / PX - PAD, t: (r.top + dy) / PX - PAD, r: r.right / PX + PAD, b: (r.bottom + dy) / PX + PAD });
    const measure = () => {
      let g: Box | null = null;
      for (const sel of BLOCK) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const b = toBox(el.getBoundingClientRect(), scrollY);
        g = g ? { l: Math.min(g.l, b.l), t: Math.min(g.t, b.t), r: Math.max(g.r, b.r), b: Math.max(g.b, b.b) } : b;
      }
      // page got shorter: remember the band it uncovered so nodes can fade into it
      if (g && goal && g.b < goal.b - 8) {
        vacant = { l: g.l, t: g.b, r: g.r, b: goal.b };
        const area = (vacant.r - vacant.l) * (vacant.b - vacant.t);
        toPlace = Math.min(12, Math.max(4, Math.round(area / 2200)));
      }
      goal = g;
      // first load: the block grows down from its top edge
      if (g && !wall) wall = { ...g, b: g.t };
      const s = document.querySelector(".density");
      slider = s ? toBox(s.getBoundingClientRect()) : null;
    };
    const ease = () => {
      const moved = { l: 0, t: 0, r: 0, b: 0 };
      if (wall && goal) {
        for (const k of ["l", "t", "r", "b"] as const) wall[k] += (goal[k] - wall[k]) * 0.1;
        const sy = scrollY / PX;
        const next = { l: wall.l, t: wall.t - sy, r: wall.r, b: wall.b - sy };
        if (view) for (const k of ["l", "t", "r", "b"] as const) moved[k] = next[k] - view[k];
        view = next;
      }
      boxes = [view, slider].filter(Boolean) as Box[];
      return moved;
    };
    const blocked = (x: number, y: number) => boxes.some((b) => x > b.l && x < b.r && y > b.t && y < b.b);

    const plot = (x: number, y: number, c: number) => {
      x |= 0; y |= 0;
      if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = c;
    };
    const rect = (x: number, y: number, s: number, c: number, hollow = false) => {
      const o = s >> 1;
      for (let i = 0; i < s; i++)
        for (let j = 0; j < s; j++) if (!hollow || !i || !j || i === s - 1 || j === s - 1) plot(x - o + i, y - o + j, c);
    };
    const line = (x0: number, y0: number, x1: number, y1: number, c: number, dash = 0) => {
      x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy, k = 0;
      for (let n = 0; n < 2000; n++) {
        if (!dash || k++ % dash === 0) plot(x0, y0, c);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    };
    const clear = (x0: number, y0: number, x1: number, y1: number) => !boxes.some((b) => crosses(x0, y0, x1, y1, b));

    const step = () => {
      sync();
      measure();
      const moved = ease();
      t += 0.004;
      frame++;
      const R = Math.min(W, H) * 0.16, R2 = R * R;
      const mx = mouse.x / PX, my = mouse.y / PX;
      const pull = mouse.inside && !mouse.blocked;
      const hits: { n: Node; edge: Edge; b: Box }[] = [];
      for (const n of nodes) {
        if (n.fade < 1) n.fade = Math.min(1, n.fade + 0.006);
        const a = noise(n.x * 0.01, n.y * 0.01, t + n.seed * 0.01) * Math.PI * 2;
        n.vx = n.vx * 0.92 + Math.cos(a) * 0.008;
        n.vy = n.vy * 0.92 + Math.sin(a) * 0.008;
        if (pull) {
          const dx = mx - n.x, dy = my - n.y, d2 = dx * dx + dy * dy;
          if (d2 < 2500) { n.act = Math.max(n.act, 1 - d2 / 2500); n.vx += dx * 0.0009; n.vy += dy * 0.0009; }
        }
        n.x += n.vx; n.y += n.vy;
        // the block is solid: a node inside is shoved to the nearest edge
        for (const b of boxes) {
          if (n.x <= b.l || n.x >= b.r || n.y <= b.t || n.y >= b.b) continue;
          const dl = n.x - b.l, dr = b.r - n.x, du = n.y - b.t, dd = b.b - n.y, m = Math.min(dl, dr, du, dd);
          const kick = 0.35 + Math.random() * 0.3;
          let edge: Edge = "b";
          if (m === dl) edge = "l";
          else if (m === dr) edge = "r";
          else if (m === du) edge = "t";
          // nothing sits on the top edge, or on the upper part of the left edge
          if (edge === "t" || (edge === "l" && n.y < b.t + (b.b - b.t) * 0.45)) edge = n.x > (b.l + b.r) / 2 ? "r" : "b";
          if (edge === "l") { n.x = b.l; n.vx = Math.min(n.vx, moved.l - kick); }
          else if (edge === "r") { n.x = b.r; n.vx = Math.max(n.vx, moved.r + kick); }
          else { n.y = b.b; n.vy = Math.max(n.vy, moved.b + kick); }
          hits.push({ n, edge, b });
        }
        if (offLimits(n.x, n.y)) park(n);
        if (n.x < -4) n.x = W + 4; if (n.x > W + 4) n.x = -4;
        if (n.y < -4) n.y = H + 4; if (n.y > H + 4) n.y = -4;
      }
      // keep nodes from settling on top of each other, which is what crumples the web
      const SEP = 15;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const c = nodes[j];
          let dx = c.x - a.x, dy = c.y - a.y;
          const d2 = dx * dx + dy * dy;
          if (d2 === 0 || d2 > SEP * SEP) continue;
          const d = Math.sqrt(d2), push = ((SEP - d) / SEP) * 0.35;
          dx /= d; dy /= d;
          a.x -= dx * push; a.y -= dy * push;
          c.x += dx * push; c.y += dy * push;
        }
      }
      // nodes pushed out together are laid out in loose rows, far enough apart
      // that their links stay lines instead of filling in a black patch
      const GAP = Math.min(W, H) * 0.075;
      const seen = new Set<Node>();
      for (const edge of ["l", "r", "t", "b"] as const) {
        const along = edge === "t" || edge === "b";
        const boxesHit = [...new Set(hits.filter((h) => h.edge === edge).map((h) => h.b))];
        for (const b of boxesHit) {
          const group = hits.filter((h) => h.edge === edge && h.b === b && !seen.has(h.n));
          if (group.length < 2) continue;
          group.forEach((h) => seen.add(h.n));
          group.sort((p, q) => (along ? p.n.x - q.n.x : p.n.y - q.n.y));
          const span = Math.max(GAP, (along ? b.r - b.l : b.b - b.t) - 8);
          const perRow = Math.max(1, Math.floor(span / GAP) + 1);
          const lo = (along ? b.l : b.t) + 4;
          group.forEach((h, i) => {
            const row = Math.floor(i / perRow), col = i % perRow;
            const count = Math.min(perRow, group.length - row * perRow);
            const start = lo + Math.max(0, (span - GAP * (count - 1)) / 2);
            const alongP = start + col * GAP + (Math.random() - 0.5) * 2;
            const out = 3 + row * GAP * 0.7;
            if (edge === "b") { h.n.x = alongP; h.n.y = b.b + out; }
            else if (edge === "t") { h.n.x = alongP; h.n.y = b.t - out; }
            else if (edge === "r") { h.n.y = alongP; h.n.x = b.r + out; }
            else { h.n.y = alongP; h.n.x = b.l - out; }
          });
        }
      }
      for (const n of nodes) if (offLimits(n.x, n.y)) park(n);
      // a shorter page just leaves the gap; a few nodes fade into it, staggered
      if (vacant && toPlace > 0 && frame % 14 === 0) {
        const sy = scrollY / PX;
        const x = vacant.l + 10 + Math.random() * Math.max(8, vacant.r - vacant.l - 20);
        const y = vacant.t + 10 + Math.random() * Math.max(8, vacant.b - vacant.t - 20) - sy;
        const donor = nodes.find((n) => n.fade > 0.85 && n.y > y + 50) ?? nodes.find((n) => n.fade > 0.85 && n.x > (view?.r ?? W));
        if (donor && !blocked(x, y)) {
          donor.x = x;
          donor.y = y;
          donor.vx = donor.vy = 0;
          donor.act = 0;
          donor.fade = -0.4 - Math.random() * 1.8;
          toPlace--;
        }
      }
      // each node keeps only its nearest few neighbours, so a crowd stays readable
      const near: [number, number][][] = nodes.map(() => []);
      for (let i = 0; i < nodes.length; i++)
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y, d2 = dx * dx + dy * dy;
          if (d2 < R2 && clear(nodes[i].x, nodes[i].y, nodes[j].x, nodes[j].y)) {
            near[i].push([j, d2]);
            near[j].push([i, d2]);
          }
        }
      const edges: [number, number, number][] = [];
      const linked = new Set<string>();
      near.forEach((list, i) => {
        list.sort((a, c) => a[1] - c[1]);
        for (const [j, d2] of list.slice(0, 2)) {
          if (d2 < SEP * SEP) continue;
          const key = i < j ? `${i}-${j}` : `${j}-${i}`;
          if (linked.has(key)) continue;
          linked.add(key);
          edges.push([i, j, d2 / R2]);
        }
      });
      // activation spreads one hop every few frames
      if (frame % 4 === 0) {
        const next = nodes.map((n) => n.act);
        for (const [i, j, d] of edges)
          if (d < 0.55) { next[j] = Math.max(next[j], nodes[i].act * 0.86); next[i] = Math.max(next[i], nodes[j].act * 0.86); }
        nodes.forEach((n, i) => (n.act = next[i]));
      }
      for (const n of nodes) n.act *= 0.985;
      if (hovered >= 0 && nodes[hovered]) nodes[hovered].act = 1;

      buf.fill(BG);
      for (const [i, j, d] of edges) {
        const a = nodes[i], b = nodes[j];
        const f = Math.min(a.fade, b.fade);
        if (f <= 0) continue;
        const lit = Math.min(a.act, b.act) > 0.25;
        if (d < 0.55) line(a.x, a.y, b.x, b.y, lit ? tone(f, true) : tone(f, false), lit ? 0 : 2);
        else line(a.x, a.y, b.x, b.y, toneLight(f), 5);
      }
      if (pull)
        for (const n of nodes) if (n.fade > 0 && (n.x - mx) ** 2 + (n.y - my) ** 2 < 2500 && clear(mx, my, n.x, n.y)) line(mx, my, n.x, n.y, INK);
      for (const n of nodes) {
        if (n.fade <= 0 || blocked(n.x, n.y) || offLimits(n.x, n.y)) continue;
        const lit = n.act > 0.25;
        if (n.core) rect(n.x, n.y, 5, lit ? tone(n.fade, true) : tone(n.fade, false), !lit);
        else rect(n.x, n.y, lit ? 3 : 2, lit ? tone(n.fade, true) : tone(n.fade, false));
      }
      if (pull) rect(mx, my, 5, INK);
      ctx.putImageData(img, 0, 0);
    };
    const loop = () => { step(); raf = requestAnimationFrame(loop); };

    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.inside = true;
      mouse.blocked = blocked(e.clientX / PX, e.clientY / PX);
    };
    const onLeave = () => (mouse.inside = false);
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest("a, button, input, label, article, .site-header, .side-nav")) return;
      if (blocked(e.clientX / PX, e.clientY / PX)) return;
      if (!nodes.length) return;
      addNode(e.clientX / PX, e.clientY / PX, true);
      nodes[nodes.length - 1].act = 1;
      nodes.shift();
    };
    // light the node closest to the hovered row's right edge
    const onOver = (e: Event) => {
      const row = (e.target as Element).closest?.(ROWS);
      if (!row) { hovered = -1; return; }
      const r = row.getBoundingClientRect(), x = (r.right + 24) / PX, y = (r.top + r.height / 2) / PX;
      let best = -1, bd = Infinity;
      nodes.forEach((n, i) => { const d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < bd) { bd = d; best = i; } });
      hovered = best;
    };
    const onResize = () => { resize(); if (still) step(); };

    palette();
    resize();
    const theme = new MutationObserver(() => { palette(); if (still) step(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    addEventListener("resize", onResize);
    addEventListener("pointermove", onMove);
    addEventListener("click", onClick);
    document.addEventListener("mouseleave", onLeave);
    document.addEventListener("mouseover", onOver);
    if (still) { redraw.current = step; step(); }
    else loop();

    return () => {
      cancelAnimationFrame(raf);
      theme.disconnect();
      removeEventListener("resize", onResize);
      removeEventListener("pointermove", onMove);
      removeEventListener("click", onClick);
      document.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("mouseover", onOver);
    };
  }, []);

  return (
    <aside className="belief-web">
      <canvas ref={ref} aria-hidden />
      {count !== null && (
        <label className="density">
          <span>nodes</span>
          <input
            type="range"
            min={MIN_NODES}
            max={MAX_NODES}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
          />
          <span className="density-count">{count}</span>
        </label>
      )}
    </aside>
  );
}
