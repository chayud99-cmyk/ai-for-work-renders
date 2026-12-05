// Procedural textures for the realism sample — all drawn on canvas at module
// load (once per page), no external files. Seeded RNG so the wood grain
// aligns across the colour / roughness maps.
import * as THREE from "three";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

function toTexture(
  c: HTMLCanvasElement,
  srgb: boolean,
  repeat?: [number, number],
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- wood ----
// One drawing pass, two outputs (colour + roughness) sharing the same seeded
// streak layout so grain and roughness line up.
function drawWood(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: "color" | "rough",
) {
  const rnd = mulberry32(1234);
  const planks = 4;
  const ph = h / planks;
  // v3: deeper walnut base (was #6b3f20) — the glass base must read
  // against the wood, not melt into it (Bos 5 Dec 14:36).
  if (mode === "color") {
    ctx.fillStyle = "#57300f";
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = "#8f8f8f"; // ~0.56 roughness base
    ctx.fillRect(0, 0, w, h);
  }
  // per-plank tone shift
  for (let p = 0; p < planks; p++) {
    const v = (rnd() - 0.5) * 0.16;
    ctx.fillStyle =
      mode === "color"
        ? v > 0
          ? `rgba(255,205,150,${v})`
          : `rgba(30,15,5,${-v})`
        : v > 0
          ? `rgba(255,255,255,${v * 0.6})`
          : `rgba(0,0,0,${-v * 0.6})`;
    ctx.fillRect(0, p * ph, w, ph);
  }
  // grain streaks: long wavy horizontal lines — BOLD so they survive at
  // 1080x1920 (a 2px line at 1024 tiles to sub-pixel on screen)
  for (let i = 0; i < 300; i++) {
    const y0 = rnd() * h;
    const amp = 2 + rnd() * 7;
    const period = 120 + rnd() * 260;
    const phase = rnd() * Math.PI * 2;
    const dark = rnd() > 0.35;
    const alpha = 0.10 + rnd() * 0.22;
    ctx.strokeStyle =
      mode === "color"
        ? dark
          ? `rgba(52,26,8,${alpha})`
          : `rgba(255,214,160,${alpha * 0.8})`
        : dark
          ? `rgba(0,0,0,${alpha})`
          : `rgba(255,255,255,${alpha * 0.7})`;
    ctx.lineWidth = 2 + rnd() * 3.5;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = y0 + Math.sin((x / period) * Math.PI * 2 + phase) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // knots: concentric ellipses
  for (let k = 0; k < 3; k++) {
    const kx = 120 + rnd() * (w - 240);
    const ky = 80 + rnd() * (h - 160);
    for (let r = 34; r > 2; r -= 5) {
      ctx.strokeStyle =
        mode === "color"
          ? `rgba(48,24,8,${0.14 + (34 - r) * 0.01})`
          : `rgba(255,255,255,${0.08 + (34 - r) * 0.008})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(kx, ky, r * 1.7, r, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // plank seams
  for (let p = 1; p < planks; p++) {
    ctx.fillStyle = mode === "color" ? "rgba(25,12,4,0.9)" : "rgba(0,0,0,0.45)";
    ctx.fillRect(0, p * ph - 3, w, 6);
    if (mode === "color") {
      ctx.fillStyle = "rgba(255,220,170,0.12)";
      ctx.fillRect(0, p * ph + 3, w, 3);
    }
  }
  // fine speckle
  for (let i = 0; i < 4200; i++) {
    const a = 0.02 + rnd() * 0.04;
    ctx.fillStyle =
      mode === "color"
        ? rnd() > 0.5
          ? `rgba(40,20,6,${a})`
          : `rgba(255,215,160,${a})`
        : `rgba(${rnd() > 0.5 ? "255,255,255" : "0,0,0"},${a})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1.4, 1.4);
  }
}

let woodCache: {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} | null = null;

export function woodTextures() {
  if (woodCache) return woodCache;
  const { c: c1, ctx: x1 } = makeCanvas(1024, 1024);
  drawWood(x1, 1024, 1024, "color");
  const { c: c2, ctx: x2 } = makeCanvas(1024, 1024);
  drawWood(x2, 1024, 1024, "rough");
  woodCache = {
    // repeat [1,2]: the table top is 30 deep now (was 14) — tiling twice
    // along z keeps the grain density the same as v1.
    map: toTexture(c1, true, [1, 2]),
    roughnessMap: toTexture(c2, false, [1, 2]),
  };
  return woodCache;
}

// ------------------------------------------------------------- coin face ----
// 512px coin face: brushed concentric metal, beaded ring, big "1", stars.
function drawCoinFace(ctx: CanvasRenderingContext2D, s: number) {
  const cx = s / 2;
  const cy = s / 2;
  // gold base, radial
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, s / 2);
  g.addColorStop(0, "#f7dc7d");
  g.addColorStop(0.55, "#e3b64a");
  g.addColorStop(0.85, "#c08f2e");
  g.addColorStop(1, "#9a6b1f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  // brushed concentric arcs
  const rnd = mulberry32(77);
  for (let i = 0; i < 170; i++) {
    const r = 12 + rnd() * (s / 2 - 14);
    const a0 = rnd() * Math.PI * 2;
    const a1 = a0 + 0.5 + rnd() * 1.6;
    ctx.strokeStyle =
      rnd() > 0.5
        ? `rgba(255,246,200,${0.04 + rnd() * 0.06})`
        : `rgba(90,55,10,${0.04 + rnd() * 0.06})`;
    ctx.lineWidth = 0.8 + rnd() * 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1);
    ctx.stroke();
  }
  // beaded ring
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const bx = cx + Math.cos(a) * (s * 0.44);
    const by = cy + Math.sin(a) * (s * 0.44);
    ctx.fillStyle = "rgba(120,75,15,0.55)";
    ctx.beginPath();
    ctx.arc(bx + 1.5, by + 1.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,240,190,0.85)";
    ctx.beginPath();
    ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // inner thin ring
  ctx.strokeStyle = "rgba(122,78,16,0.6)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.335, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,242,200,0.5)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.335 - 3, 0, Math.PI * 2);
  ctx.stroke();
  // embossed "1": dark offset + light face
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${Math.round(s * 0.42)}px Georgia, serif`;
  ctx.fillStyle = "rgba(110,68,12,0.9)";
  ctx.fillText("1", cx + 4, cy + 6);
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText("1", cx, cy);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillText("1", cx - 2, cy - 3);
  // four small stars around the "1"
  const star = (x: number, y: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.42;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(255,244,200,0.9)";
    ctx.fill();
  };
  star(cx - s * 0.2, cy - s * 0.24, 13);
  star(cx + s * 0.2, cy - s * 0.24, 13);
  star(cx - s * 0.2, cy + s * 0.24, 13);
  star(cx + s * 0.2, cy + s * 0.24, 13);
}

let coinFaceCache: THREE.CanvasTexture | null = null;
export function coinFaceTexture() {
  if (coinFaceCache) return coinFaceCache;
  const { c, ctx } = makeCanvas(512, 512);
  drawCoinFace(ctx, 512);
  coinFaceCache = toTexture(c, true);
  return coinFaceCache;
}

// ------------------------------------------------------- coin edge (reed) ----
let coinEdgeCache: THREE.CanvasTexture | null = null;
export function coinEdgeBump() {
  if (coinEdgeCache) return coinEdgeCache;
  const { c, ctx } = makeCanvas(256, 64);
  for (let x = 0; x < 256; x += 4) {
    const v = (x / 4) % 2 === 0 ? 235 : 30;
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 2, 64);
  }
  coinEdgeCache = toTexture(c, false, [24, 1]);
  return coinEdgeCache;
}

// --------------------------------------------------- coin roughness noise ----
let coinRoughCache: THREE.CanvasTexture | null = null;
export function coinRoughness() {
  if (coinRoughCache) return coinRoughCache;
  const { c, ctx } = makeCanvas(256, 256);
  const rnd = mulberry32(99);
  ctx.fillStyle = "#2e2e2e"; // ~0.18 base roughness
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const g = 30 + Math.floor(rnd() * 45);
    ctx.fillStyle = `rgba(${g},${g},${g},0.5)`;
    const r = 2 + rnd() * 14;
    ctx.beginPath();
    ctx.arc(rnd() * 256, rnd() * 256, r, 0, Math.PI * 2);
    ctx.fill();
  }
  coinRoughCache = toTexture(c, false);
  return coinRoughCache;
}

// ------------------------------------------------------------ backdrop ----
// Warm lit indoor wall — NEVER black. The Bos rejected the v1 backdrop:
// its top was near-black (#0d0805) and the top ~40% of the frame was an
// empty dark void during the spin. This version is a warm wall with a soft
// lamp glow, light at the top (ceiling light) grading to deeper brown
// where the wall meets the table.
let backdropCache: THREE.CanvasTexture | null = null;
export function backdropTexture() {
  if (backdropCache) return backdropCache;
  const { c, ctx } = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#9a744a");
  g.addColorStop(0.45, "#7d5a34");
  g.addColorStop(1, "#503722");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  // Soft warm lamp glow, upper left — an out-of-focus light source.
  const glow = ctx.createRadialGradient(150, 130, 10, 150, 130, 260);
  glow.addColorStop(0, "rgba(255,220,160,0.55)");
  glow.addColorStop(0.5, "rgba(255,205,140,0.22)");
  glow.addColorStop(1, "rgba(255,205,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);
  // Gentle second glow, upper right, dimmer.
  const glow2 = ctx.createRadialGradient(400, 90, 10, 400, 90, 200);
  glow2.addColorStop(0, "rgba(255,225,180,0.35)");
  glow2.addColorStop(1, "rgba(255,225,180,0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, 512, 512);
  backdropCache = toTexture(c, true);
  return backdropCache;
}
