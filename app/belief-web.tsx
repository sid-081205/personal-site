"use client";

import { useEffect, useRef, useState } from "react";

const PX = 3;
const MIN_NODES = 0;
const MAX_NODES = 300;

type Node = { x: number; y: number; vx: number; vy: number; core: boolean; act: number; seed: number };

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

function rgb(css: string): [number, number, number] {
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}
const pack = ([r, g, b]: number[]) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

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
    const nodes: Node[] = [];
    const mouse = { x: -9999, y: -9999, inside: false };
    let t = 0, raf = 0, ready = false;

    const palette = () => {
      const s = getComputedStyle(document.documentElement);
      const paper = rgb(s.getPropertyValue("--paper").trim());
      const ink = rgb(s.getPropertyValue("--ink").trim());
      BG = pack(paper);
      INK = pack(ink);
      MID = pack(mix(paper, ink, 0.5));
      LIGHT = pack(mix(paper, ink, 0.25));
    };
    const addNode = (x: number, y: number, core: boolean) =>
      nodes.push({ x, y, vx: 0, vy: 0, core, act: 0, seed: Math.random() * 100 });
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = Math.max(1, Math.ceil(r.width / PX));
      H = Math.max(1, Math.ceil(r.height / PX));
      canvas.width = W;
      canvas.height = H;
      img = ctx.createImageData(W, H);
      buf = new Uint32Array(img.data.buffer);
      if (!ready) {
        ready = true;
        const raw = localStorage.getItem("nodes"), saved = Number(raw);
        const n = raw !== null && saved >= MIN_NODES && saved <= MAX_NODES ? saved : Math.round((W * H) / 900);
        target.current = n;
        setCount(n);
      }
      while (nodes.length < target.current) addNode(Math.random() * W, Math.random() * H, Math.random() < 0.12);
      if (nodes.length > target.current) nodes.length = target.current;
    };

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

    const step = () => {
      while (nodes.length < target.current) addNode(Math.random() * W, Math.random() * H, Math.random() < 0.12);
      if (nodes.length > target.current) nodes.length = target.current;
      t += 0.004;
      const R = Math.min(W, H) * 0.2, R2 = R * R;
      const mx = mouse.x / PX, my = mouse.y / PX;
      for (const n of nodes) {
        const a = noise(n.x * 0.01, n.y * 0.01, t + n.seed * 0.01) * Math.PI * 2;
        n.vx = n.vx * 0.92 + Math.cos(a) * 0.012;
        n.vy = n.vy * 0.92 + Math.sin(a) * 0.012;
        if (mouse.inside) {
          const dx = mx - n.x, dy = my - n.y, d2 = dx * dx + dy * dy;
          if (d2 < 2500) { n.act = Math.max(n.act, 1 - d2 / 2500); n.vx += dx * 0.0009; n.vy += dy * 0.0009; }
        }
        n.x += n.vx; n.y += n.vy;
        if (n.x < -4) n.x = W + 4; if (n.x > W + 4) n.x = -4;
        if (n.y < -4) n.y = H + 4; if (n.y > H + 4) n.y = -4;
        n.act *= 0.985;
      }
      // a little space so the web stays open
      const SEP = 12;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          let dx = b.x - a.x, dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          if (d2 === 0 || d2 > SEP * SEP) continue;
          const d = Math.sqrt(d2), push = ((SEP - d) / SEP) * 0.3;
          dx /= d; dy /= d;
          a.x -= dx * push; a.y -= dy * push;
          b.x += dx * push; b.y += dy * push;
        }
      }
      const edges: [number, number, number][] = [];
      const near: [number, number][][] = nodes.map(() => []);
      for (let i = 0; i < nodes.length; i++)
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > SEP * SEP) { near[i].push([j, d2]); near[j].push([i, d2]); }
        }
      const linked = new Set<string>();
      near.forEach((list, i) => {
        list.sort((a, b) => a[1] - b[1]);
        for (const [j, d2] of list.slice(0, 2)) {
          const key = i < j ? `${i}-${j}` : `${j}-${i}`;
          if (linked.has(key)) continue;
          linked.add(key);
          edges.push([i, j, d2 / R2]);
        }
      });

      buf.fill(BG);
      for (const [i, j, d] of edges) {
        const a = nodes[i], b = nodes[j], lit = Math.min(a.act, b.act) > 0.25;
        if (d < 0.55) line(a.x, a.y, b.x, b.y, lit ? INK : MID, lit ? 0 : 2);
        else line(a.x, a.y, b.x, b.y, LIGHT, 5);
      }
      if (mouse.inside) for (const n of nodes) if ((n.x - mx) ** 2 + (n.y - my) ** 2 < 2500) line(mx, my, n.x, n.y, INK);
      for (const n of nodes) {
        const lit = n.act > 0.25;
        if (n.core) rect(n.x, n.y, 5, lit ? INK : MID, !lit);
        else rect(n.x, n.y, lit ? 3 : 2, lit ? INK : MID);
      }
      if (mouse.inside) rect(mx, my, 5, INK);
      ctx.putImageData(img, 0, 0);
    };
    const loop = () => { step(); raf = requestAnimationFrame(loop); };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      mouse.inside = mouse.x >= 0 && mouse.y >= 0 && mouse.x < r.width && mouse.y < r.height;
    };
    const onLeave = () => (mouse.inside = false);
    const onClick = () => {
      if (!mouse.inside || !nodes.length) return;
      addNode(mouse.x / PX, mouse.y / PX, true);
      nodes[nodes.length - 1].act = 1;
      nodes.shift();
    };

    palette();
    resize();
    const theme = new MutationObserver(() => { palette(); if (still) step(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    addEventListener("resize", resize);
    addEventListener("pointermove", onMove);
    document.addEventListener("mouseleave", onLeave);
    canvas.addEventListener("click", onClick);
    if (still) { redraw.current = step; step(); }
    else loop();

    return () => {
      cancelAnimationFrame(raf);
      theme.disconnect();
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      canvas.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <aside className="belief-web">
      <canvas ref={ref} aria-hidden />
      {count !== null && (
        <label className="density">
          <span>nodes</span>
          <input type="range" min={MIN_NODES} max={MAX_NODES} value={count} onChange={(e) => setCount(Number(e.target.value))} />
          <span className="density-count">{count}</span>
        </label>
      )}
    </aside>
  );
}
