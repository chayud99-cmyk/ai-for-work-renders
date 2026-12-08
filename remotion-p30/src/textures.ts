// P27 kitchen textures + studio env — procedural canvas only, no external files.
// Adapted from P26 textures.ts: lavender-grey plaster wall (never a flat
// void — Bos rule 5 Dec 10:38), wood counter, soft radial glow sprite,
// cream tile backsplash.
// Env lessons from the sample (do not regress):
// - Build the PMREM env SYNCHRONOUSLY in onCreated + an extra advance():
//   @remotion/three sets frameloop='never', an effect-set env never appears
//   in stills (flat metal renders black).
// - Bright panels on all sides + centre panels on the camera axis, or a
//   camera-facing flat face reflects the dark wall behind the camera and
//   reads black (RoomEnvironment has the same hole).
// - setupEnv here sets ONLY environment + environmentIntensity: it must NOT
//   touch scene.background / scene.fog — P27 keeps bg #A89BC0 and the JSX
//   fog (#A89BC0, 20..38).
import * as THREE from "three";
import type { RootState } from "@react-three/fiber";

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

// ------------------------------------------------------------ wood table ----
// Warm brown planks: horizontal boards with grain lines, knots, and tonal
// variation, so the table reads as real wood under the candle, not a flat
// brown slab. Seams between planks + grain drawn at 9 offsets so the
// canvas tiles seamlessly (P21 marble lesson: unstitched repeats show a
// straight seam line).
function drawWood(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rnd = mulberry32(2305);
  ctx.fillStyle = "#6B4A2F";
  ctx.fillRect(0, 0, w, h);
  const wrap = (fn: (dx: number, dy: number) => void) => {
    for (const dx of [-w, 0, w])
      for (const dy of [-h, 0, h]) fn(dx, dy);
  };
  const plankH = 128;
  for (let py = 0; py < h; py += plankH) {
    const tone = 0.9 + rnd() * 0.25;
    const base: [number, number, number] = [107, 74, 47];
    const shade = (c: number) => Math.max(0, Math.min(255, Math.round(c * tone)));
    wrap((dx, dy) => {
      ctx.fillStyle = `rgb(${shade(base[0])},${shade(base[1])},${shade(base[2])})`;
      ctx.fillRect(dx, py + dy, w, plankH - 3);
      // dark seam between planks
      ctx.fillStyle = "rgba(40,24,12,0.85)";
      ctx.fillRect(dx, py + dy + plankH - 3, w, 3);
    });
    // grain lines inside the plank (long wavy horizontals)
    for (let g = 0; g < 14; g++) {
      const y0 = py + 8 + rnd() * (plankH - 20);
      const dark = rnd() > 0.4;
      wrap((dx, dy) => {
        ctx.strokeStyle = dark ? `rgba(60,36,18,${0.18 + rnd() * 0.22})` : `rgba(190,150,105,${0.10 + rnd() * 0.12})`;
        ctx.lineWidth = 1 + rnd() * 2;
        ctx.beginPath();
        ctx.moveTo(dx, y0 + dy);
        for (let x = 0; x <= w; x += 64) {
          ctx.lineTo(dx + x, y0 + dy + Math.sin(x * 0.02 + g) * 3 + (rnd() - 0.5) * 2);
        }
        ctx.stroke();
      });
    }
    // one knot per plank, sometimes
    if (rnd() > 0.45) {
      const kx = rnd() * w;
      const ky = py + plankH / 2 + (rnd() - 0.5) * 50;
      wrap((dx, dy) => {
        for (let r = 16; r > 2; r -= 4) {
          ctx.strokeStyle = `rgba(52,30,14,${0.35 - r * 0.012})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(kx + dx, ky + dy, r * 1.6, r, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
    }
  }
  // fine speckle
  for (let i = 0; i < 2200; i++) {
    const a = 0.03 + rnd() * 0.05;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,220,170,${a})` : `rgba(30,18,8,${a})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1.6, 1.6);
  }
}

let woodCache: THREE.CanvasTexture | null = null;

export function woodTexture() {
  if (woodCache) return woodCache;
  const { c, ctx } = makeCanvas(1024, 1024);
  drawWood(ctx, 1024, 1024);
  woodCache = toTexture(c, true, [2, 2]);
  return woodCache;
}

// ------------------------------------------------------- handle wood ----
// Hickory hammer handle: fine grain running ALONG the handle. A cylinder's
// v axis runs along its height (= the handle length), so grain lines are
// vertical in the canvas. (P30 v2: the v1 handle was a plain tan cylinder
// with no grain — it read as a plastic toy stick.)
let handleWoodCache: THREE.CanvasTexture | null = null;

export function handleWoodTexture() {
  if (handleWoodCache) return handleWoodCache;
  const { c, ctx } = makeCanvas(256, 256);
  const rnd = mulberry32(3007);
  ctx.fillStyle = "#C89B6A";
  ctx.fillRect(0, 0, 256, 256);
  // long grain streaks, vertical (along the handle)
  for (let g = 0; g < 34; g++) {
    const x0 = rnd() * 256;
    const dark = rnd() > 0.35;
    ctx.strokeStyle = dark ? `rgba(120,80,40,${0.12 + rnd() * 0.2})` : `rgba(230,190,140,${0.1 + rnd() * 0.12})`;
    ctx.lineWidth = 0.8 + rnd() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    for (let y = 0; y <= 256; y += 32) {
      ctx.lineTo(x0 + Math.sin(y * 0.03 + g) * 2.5 + (rnd() - 0.5) * 1.5, y);
    }
    ctx.stroke();
  }
  // fine speckle
  for (let i = 0; i < 500; i++) {
    const a = 0.02 + rnd() * 0.04;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,225,180,${a})` : `rgba(110,70,35,${a})`;
    ctx.fillRect(rnd() * 256, rnd() * 256, 1.4, 1.4);
  }
  handleWoodCache = toTexture(c, true, [2, 1]);
  return handleWoodCache;
}

// ----------------------------------------------------------- plaster wall ----
// Deep slate-teal plaster (P30): muted teal base with large soft
// mottling + faint vertical streaks + speckle, so the wall has visible
// depth under the room light instead of one flat slab. (P29's copy of
// this file used dusty plum #7A5A7E — the base colour is per-project.)
function drawPlaster(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rnd = mulberry32(2506);
  ctx.fillStyle = "#2F5D5A";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 70 + rnd() * 200;
    const tint = rnd() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.06)";
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, tint);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // faint vertical streaks (plaster trowel marks) — FEW, SHORT, FAINT:
  // fix loop #1: the v1 streaks (90, up to 220 long) read as vertical
  // rain/scratches across the whole wall in f000.
  for (let i = 0; i < 12; i++) {
    const x = rnd() * w;
    const y0 = rnd() * h;
    const len = 20 + rnd() * 30;
    const a = 0.005 + rnd() * 0.007;
    ctx.strokeStyle = rnd() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.lineWidth = 2 + rnd() * 6;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x + (rnd() - 0.5) * 8, y0 + len);
    ctx.stroke();
  }
  for (let i = 0; i < 2000; i++) {
    const a = 0.02 + rnd() * 0.04;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
  }
}

let plasterCache: THREE.CanvasTexture | null = null;

export function plasterTexture() {
  if (plasterCache) return plasterCache;
  const { c, ctx } = makeCanvas(512, 512);
  drawPlaster(ctx, 512, 512);
  plasterCache = toTexture(c, true, [3, 1.2]);
  return plasterCache;
}

// ------------------------------------------------------------ glow sprite ----
// Soft radial gradient (white core fading to transparent), tinted by the
// material colour at use time: the flame halo (orange) and the blue-zone
// glow (blue) share this one texture.
let glowCache: THREE.CanvasTexture | null = null;

export function glowTexture() {
  if (glowCache) return glowCache;
  const { c, ctx } = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,255,255,0.55)");
  g.addColorStop(0.7, "rgba(255,255,255,0.18)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowCache = toTexture(c, false);
  return glowCache;
}

// Vertical flame gradient (deep orange at the base -> bright yellow at
// the tip) for the outer flame lathe. Fix loop #2: the v1 flame used a
// meshStandardMaterial + key light, which washed it out to flat pale
// cream (f168/f264 — a plastic toy flame). A meshBasicMaterial with this
// gradient gives the real flame's colour ramp, unlit and exact.
// LatheGeometry v runs 0->1 along the profile points (bottom -> top),
// so gradient stop 0 is the flame base.
let flameCache: THREE.CanvasTexture | null = null;

export function flameTexture() {
  if (flameCache) return flameCache;
  const { c, ctx } = makeCanvas(16, 256);
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0, "#FF6A00");
  g.addColorStop(0.35, "#FF9E00");
  g.addColorStop(0.65, "#FFC93C");
  g.addColorStop(0.85, "#FFE066");
  g.addColorStop(1, "#FFF3B0");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  flameCache = toTexture(c, true);
  return flameCache;
}

// ------------------------------------------------------------ word card ----
// "KIRI" placard print: dark letters on a TRANSPARENT canvas (no fill,
// no border). The physics, worked out in fix loops #1-#3: a mirror
// reverses a print that faces the MIRROR (-Z face). The print reads
// correctly from -Z, so its world-x layout is "backwards"; the z-mirror
// preserves that layout, so the image reads reversed from the camera.
// A print on the camera-facing (+Z) face reads the SAME in the mirror
// (the z-mirror + back-face flips cancel — proven by the f000 stills).
// So the print lives on the placard's -Z face, the camera sees a blank
// cream board, and the mirror shows the reversed word. Dark letters on
// the copy's dim cream board = contrast. Font: bold DejaVu Sans.
let wordCache: THREE.CanvasTexture | null = null;

export function wordTexture() {
  if (wordCache) return wordCache;
  const { c, ctx } = makeCanvas(1024, 533);
  // transparent background — only the letters are opaque
  // the word, centred, dark slate ink
  ctx.fillStyle = "#16222E";
  ctx.font = "800 340px Arial, Helvetica, 'DejaVu Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KIRI", 512, 280);
  wordCache = toTexture(c, true);
  return wordCache;
}

// Vertical gradient overlay for the wall: dark warm #2A140D at the top
// fading to transparent — smooth, single-instance (no repeat), so it
// cannot band.
let wallGradientCache: THREE.CanvasTexture | null = null;

export function wallGradientTexture() {
  if (wallGradientCache) return wallGradientCache;
  const { c, ctx } = makeCanvas(16, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "rgba(42,20,13,0.9)");
  g.addColorStop(0.65, "rgba(42,20,13,0)");
  g.addColorStop(1, "rgba(42,20,13,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 512);
  wallGradientCache = toTexture(c, true);
  return wallGradientCache;
}

// ------------------------------------------------------------ tile band ----
// Cream kitchen tiles with grout lines, for the backsplash band behind the
// stove: 4x2 tiles per canvas tile, offset rows, warm grout.
let tileCache: THREE.CanvasTexture | null = null;

export function tileTexture() {
  if (tileCache) return tileCache;
  const { c, ctx } = makeCanvas(512, 256);
  const rnd = mulberry32(2506);
  ctx.fillStyle = "#C9B892";
  ctx.fillRect(0, 0, 512, 256);
  const tw = 128;
  const th = 128;
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col < 5; col++) {
      const x = col * tw + (row % 2 === 0 ? 0 : tw / 2);
      const tone = 0.94 + rnd() * 0.1;
      const base: [number, number, number] = [239, 227, 200];
      const shade = (v: number) => Math.max(0, Math.min(255, Math.round(v * tone)));
      ctx.fillStyle = `rgb(${shade(base[0])},${shade(base[1])},${shade(base[2])})`;
      ctx.fillRect(x + 3, row * th + 3, tw - 6, th - 6);
      // subtle glaze shading, top lighter
      const g = ctx.createLinearGradient(0, row * th, 0, (row + 1) * th);
      g.addColorStop(0, "rgba(255,255,255,0.10)");
      g.addColorStop(1, "rgba(0,0,0,0.06)");
      ctx.fillStyle = g;
      ctx.fillRect(x + 3, row * th + 3, tw - 6, th - 6);
    }
  }
  tileCache = toTexture(c, true, [4, 1]);
  return tileCache;
}

// ------------------------------------------------------------ skin ----
// Human skin: warm base with faint darker speckle + a few soft crease
// arcs, low contrast so it reads as skin under the room light instead
// of flat plastic (hand-fix loop, Part 29). Applied to palm / fingers /
// forearm; nails use a separate smooth material.
let skinCache: THREE.CanvasTexture | null = null;

export function skinTexture() {
  if (skinCache) return skinCache;
  const { c, ctx } = makeCanvas(256, 256);
  const rnd = mulberry32(2909);
  ctx.fillStyle = "#E8B98A";
  ctx.fillRect(0, 0, 256, 256);
  // large soft tonal patches (skin is never one flat tone)
  for (let i = 0; i < 14; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const r = 30 + rnd() * 70;
    const tint = rnd() > 0.5 ? "rgba(255,220,190,0.05)" : "rgba(160,110,70,0.05)";
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, tint);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // fine speckle (pores)
  for (let i = 0; i < 1600; i++) {
    const a = 0.02 + rnd() * 0.04;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,230,200,${a})` : `rgba(150,100,60,${a})`;
    ctx.fillRect(rnd() * 256, rnd() * 256, 1.4, 1.4);
  }
  skinCache = toTexture(c, true, [1, 1]);
  return skinCache;
}

// ------------------------------------------------------------------ env ----
// Custom studio environment (no network): emissive panels + a dark shell,
// baked to a PMREM env map. Same layout as P21/P24; the shell is a dark
// lavender-grey (#453E55) so reflections keep the lavender-kitchen tone.
export function makeStudioEnv(): THREE.Scene {
  const scene = new THREE.Scene();
  const panel = (
    color: string,
    intensity: number,
    pos: [number, number, number],
    size: [number, number],
  ) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(size[0], size[1]),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel("#fff2dd", 6, [0, 6, 8], [12, 7]); // big warm softbox, front-top
  panel("#cfe4ff", 2.5, [-9, 2, 1], [6, 4]); // cool fill, left
  panel("#ffd9a0", 3, [6, 4, -6], [6, 5]); // warm rim, back-right
  panel("#5a3a1a", 1.2, [0, -7, 0], [10, 10]); // dim warm floor bounce
  panel("#ffe8c8", 3, [-7, 1.5, 6], [7, 4]); // front-left
  panel("#ffe8c8", 3, [7, 1.5, 6], [7, 4]); // front-right
  panel("#ffe8c8", 2.5, [-7, 2, -6], [7, 4]); // back-left
  panel("#ffe8c8", 2.5, [7, 2, -6], [7, 4]); // back-right
  panel("#fff2dd", 3.5, [0, 1, 9], [10, 6]); // behind camera
  panel("#fff2dd", 2.5, [0, 3, -9], [10, 6]); // centre-back
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(34, 22, 34),
    new THREE.MeshBasicMaterial({ color: "#4A3550", side: THREE.BackSide }),
  );
  scene.add(shell);
  return scene;
}

// Install the PMREM studio env SYNCHRONOUSLY in onCreated + an extra
// advance(). MUST NOT live in a useEffect. Sets ONLY environment +
// environmentIntensity — background and fog stay as the JSX declares them.
export function setupEnv(state: RootState): void {
  const pmrem = new THREE.PMREMGenerator(state.gl);
  const env = pmrem.fromScene(makeStudioEnv(), 0.04).texture;
  state.scene.environment = env;
  state.scene.environmentIntensity = 0.5;
  state.advance(performance.now());
  pmrem.dispose();
}
